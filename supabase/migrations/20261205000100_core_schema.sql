-- Reviewiro MVP schema.
--
-- Shape of the data:
--   organizations ─┬─ members, invites
--                  ├─ google_connections ── locations ── reviews
--                  │                                      └─ drafts ── approvals ── approval_tokens
--                  │                                               └─ posted_replies
--                  └─ audit_log
--
-- Every child row carries org_id, and composite foreign keys make sure a
-- child's org_id always matches its parent's. A bug in a server route can
-- therefore never attach a review to another organization's location.
--
-- Two rules that back up checkReply() at the database level:
--   1. A draft can only be sent for approval if it passed the checker.
--   2. A posted reply must be the exact text of a draft that passed.

-- ─── Types ──────────────────────────────────────────────────────────────────

create type public.business_type as enum (
  -- strict rule pack
  'dental', 'medical', 'vet', 'law', 'accounting',
  -- friendly rule pack
  'restaurant', 'retail', 'home_services', 'other'
);

create type public.reply_tone as enum ('warm', 'professional', 'brief');

create type public.plan as enum ('free', 'friendly', 'protected', 'group');

create type public.billing_status as enum ('trialing', 'active', 'past_due', 'canceled');

-- owner: everything. approver: "can approve". suggester: "needs approval".
create type public.member_role as enum ('owner', 'approver', 'suggester');

create type public.google_connection_status as enum ('active', 'needs_reconnect', 'revoked');

create type public.review_status as enum (
  'needs_reply',        -- no reply yet, nothing waiting
  'awaiting_approval',  -- a checked draft is waiting for an owner or approver
  'posted',             -- sent to Google, not yet confirmed live
  'live',               -- Google shows the reply
  'held',               -- Google held or rejected the reply: needs a fix
  'skipped',            -- owner chose not to reply
  'had_reply'           -- already had a reply when imported
);

create type public.draft_source as enum ('ai', 'human', 'safe_rewrite');

create type public.approval_status as enum ('pending', 'approved', 'sent_back', 'expired');

-- sms and auto come later; add them with ALTER TYPE ... ADD VALUE.
create type public.decision_channel as enum ('app', 'email');

create type public.posted_reply_state as enum ('verifying', 'live', 'held', 'removed');

-- ─── Helpers ────────────────────────────────────────────────────────────────

create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── Organizations ──────────────────────────────────────────────────────────

create table public.organizations (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (length(trim(name)) > 0),

  -- Reply settings. business_type picks the rule pack in @reviewiro/core.
  business_type           public.business_type,           -- null until onboarding picks one
  tone                    public.reply_tone not null default 'warm',
  sign_off                text,                           -- e.g. "Dr. Lee and the team"
  phone                   text,                           -- the only phone number a reply may include

  -- Billing is per location: the bill is plan price x active locations.
  plan                    public.plan not null default 'free',
  billing_status          public.billing_status not null default 'trialing',
  trial_ends_at           timestamptz not null default now() + interval '14 days',
  billing_customer_id     text unique,                    -- payment provider ids, not chosen yet
  billing_subscription_id text unique,

  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

-- ─── Members and invites ────────────────────────────────────────────────────

create table public.members (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations (id) on delete cascade,
  user_id           uuid not null references auth.users (id) on delete cascade,
  role              public.member_role not null,

  -- Copied from the sign-in so teammates can see each other without
  -- reading auth.users.
  display_name      text,
  email             text not null,

  -- Notification preferences.
  email_alerts      boolean not null default true,
  quiet_hours_start time,                                 -- both null = no quiet hours
  quiet_hours_end   time,
  timezone          text not null default 'America/Chicago',

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  unique (org_id, user_id),
  unique (id, org_id),
  check ((quiet_hours_start is null) = (quiet_hours_end is null))
);

create index members_user_id_idx on public.members (user_id);

create trigger members_updated_at before update on public.members
  for each row execute function public.set_updated_at();

create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  email       text not null check (email = lower(email)),
  role        public.member_role not null check (role <> 'owner'),
  invited_by  uuid references auth.users (id) on delete set null,
  token_hash  bytea not null unique,                      -- sha256 of the invite link secret
  expires_at  timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at  timestamptz not null default now()
);

-- One open invite per email per organization.
create unique index invites_open_email_idx on public.invites (org_id, email)
  where accepted_at is null;

-- ─── Google ─────────────────────────────────────────────────────────────────

create table public.google_connections (
  id                      uuid primary key default gen_random_uuid(),
  org_id                  uuid not null references public.organizations (id) on delete cascade,
  google_account_id       text not null,                  -- Google's stable user id ("sub")
  google_email            text not null,
  -- Encrypted by @reviewiro/core before it reaches the database. The check
  -- refuses Google's plain refresh token format ("1//...") as a backstop.
  refresh_token_encrypted text not null
    check (length(refresh_token_encrypted) > 0 and refresh_token_encrypted !~ '^1//'),
  scopes                  text[] not null default '{}',
  status                  public.google_connection_status not null default 'active',
  last_error              text,
  connected_by            uuid references auth.users (id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),

  unique (org_id, google_account_id),
  unique (id, org_id)
);

create trigger google_connections_updated_at before update on public.google_connections
  for each row execute function public.set_updated_at();

create table public.locations (
  id                   uuid primary key default gen_random_uuid(),
  org_id               uuid not null references public.organizations (id) on delete cascade,
  google_connection_id uuid,
  google_account_name  text not null,                     -- "accounts/123"
  google_location_name text not null,                     -- "locations/456"
  title                text not null,
  address              text,
  phone                text,                              -- this location's own number, allowed in replies
  timezone             text not null default 'America/Chicago',

  -- Active locations are synced and billed. Turning one off keeps its history.
  is_active            boolean not null default true,
  last_synced_at       timestamptz,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  unique (org_id, google_location_name),
  unique (id, org_id),
  -- If the Google connection is deleted, keep the location and its reviews.
  foreign key (google_connection_id, org_id)
    references public.google_connections (id, org_id)
    on delete set null (google_connection_id)
);

create trigger locations_updated_at before update on public.locations
  for each row execute function public.set_updated_at();

-- ─── Reviews ────────────────────────────────────────────────────────────────

create table public.reviews (
  id                    uuid primary key default gen_random_uuid(),
  org_id                uuid not null,
  location_id           uuid not null,
  google_review_id      text not null,
  reviewer_name         text,
  star_rating           smallint not null check (star_rating between 1 and 5),
  comment               text,                             -- Google allows rating-only reviews
  review_created_at     timestamptz not null,
  review_updated_at     timestamptz,

  status                public.review_status not null default 'needs_reply',

  -- The one-time audit of past replies: a reply that was already on Google
  -- when we imported the review, and whether checkReply() flagged it.
  existing_reply        text,
  existing_reply_risky  boolean not null default false,
  existing_reply_check  jsonb,

  -- The inbox's three tabs, kept in one place so web and mobile agree.
  inbox_tab text generated always as (
    case
      when status in ('needs_reply', 'awaiting_approval') then 'needs_reply'
      when status = 'held' or (status = 'had_reply' and existing_reply_risky) then 'needs_fix'
      when status in ('posted', 'live', 'had_reply') then 'replied'
      else null                                         -- skipped
    end
  ) stored,

  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  unique (location_id, google_review_id),
  unique (id, org_id),
  foreign key (location_id, org_id) references public.locations (id, org_id) on delete cascade
);

create index reviews_inbox_idx on public.reviews (org_id, inbox_tab, review_created_at desc);
create index reviews_location_idx on public.reviews (location_id, review_created_at desc);

create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

-- ─── Drafts ─────────────────────────────────────────────────────────────────
-- A draft is never edited. An edit makes a new draft, which is checked again.

create table public.drafts (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null,
  review_id       uuid not null,
  body            text not null,
  source          public.draft_source not null,
  author_user_id  uuid references auth.users (id) on delete set null,  -- null for AI drafts

  -- The result of checkReply() on exactly this body.
  check_passed    boolean not null,
  check_result    jsonb not null,
  checker_version text not null,

  created_at      timestamptz not null default now(),

  unique (id, org_id),
  unique (id, review_id, org_id),
  foreign key (review_id, org_id) references public.reviews (id, org_id) on delete cascade
);

create index drafts_review_idx on public.drafts (review_id, created_at desc);

-- ─── Approvals ──────────────────────────────────────────────────────────────

create table public.approvals (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null,
  review_id    uuid not null,
  draft_id     uuid not null,
  status       public.approval_status not null default 'pending',
  requested_by uuid references auth.users (id) on delete set null,  -- null when the AI asked
  decided_by   uuid references auth.users (id) on delete set null,
  decided_via  public.decision_channel,
  decided_at   timestamptz,
  note         text,                                     -- "sent back" note for a suggester
  expires_at   timestamptz not null default now() + interval '24 hours',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (id, org_id),
  foreign key (draft_id, review_id, org_id)
    references public.drafts (id, review_id, org_id) on delete cascade,
  -- A decision has a time and a channel; a pending or expired approval has neither.
  check ((status in ('approved', 'sent_back')) = (decided_at is not null)),
  check ((status in ('approved', 'sent_back')) = (decided_via is not null))
);

-- Only one approval can be waiting per review.
create unique index approvals_one_pending_idx on public.approvals (review_id)
  where status = 'pending';

create trigger approvals_updated_at before update on public.approvals
  for each row execute function public.set_updated_at();

-- ─── Approval link tokens ───────────────────────────────────────────────────
-- The link carries a signed token (signed in @reviewiro/core). The database
-- stores only its sha256, so a database leak can't be turned into approvals.
-- Single use and the 24-hour limit are enforced here, by consume_approval_token().

create table public.approval_tokens (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null,
  approval_id uuid not null,
  member_id   uuid not null,                             -- who the link was sent to
  token_hash  bytea not null unique check (length(token_hash) = 32),
  expires_at  timestamptz not null default now() + interval '24 hours',
  used_at     timestamptz,
  created_at  timestamptz not null default now(),

  foreign key (approval_id, org_id) references public.approvals (id, org_id) on delete cascade,
  foreign key (member_id, org_id) references public.members (id, org_id) on delete cascade,
  check (expires_at <= created_at + interval '24 hours')
);

create index approval_tokens_approval_idx on public.approval_tokens (approval_id);

-- Marks a token used and returns it, or returns nothing if it is unknown,
-- already used or expired. The single UPDATE makes double taps safe: only
-- one caller can ever get the row back.
create function public.consume_approval_token(p_token_hash bytea)
returns setof public.approval_tokens
language sql
volatile
set search_path = ''
as $$
  update public.approval_tokens
     set used_at = now()
   where token_hash = p_token_hash
     and used_at is null
     and expires_at > now()
  returning *;
$$;

-- ─── Posted replies ─────────────────────────────────────────────────────────
-- What was actually sent to Google, and what Google did with it. Checked
-- about 1, 6 and 24 hours after posting.

create table public.posted_replies (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null,
  review_id          uuid not null,
  draft_id           uuid not null,
  approval_id        uuid,
  body               text not null,
  posted_by          uuid references auth.users (id) on delete set null,
  posted_at          timestamptz not null default now(),

  state              public.posted_reply_state not null default 'verifying',
  policy_violation   jsonb,                              -- Google's reason when held
  check_count        smallint not null default 0,
  last_checked_at    timestamptz,
  next_check_at      timestamptz default now() + interval '1 hour',

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  foreign key (draft_id, review_id, org_id)
    references public.drafts (id, review_id, org_id) on delete cascade,
  foreign key (approval_id, org_id)
    references public.approvals (id, org_id) on delete set null (approval_id)
);

create index posted_replies_review_idx on public.posted_replies (review_id, posted_at desc);
create index posted_replies_due_idx on public.posted_replies (next_check_at)
  where state = 'verifying';

create trigger posted_replies_updated_at before update on public.posted_replies
  for each row execute function public.set_updated_at();

-- ─── Checker backstop ───────────────────────────────────────────────────────

create function public.require_checked_draft() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  d public.drafts;
begin
  select * into d from public.drafts where id = new.draft_id;

  if not d.check_passed then
    raise exception 'Draft % did not pass checkReply() and cannot be %',
      new.draft_id,
      case tg_table_name when 'approvals' then 'sent for approval' else 'posted' end
      using errcode = 'check_violation';
  end if;

  if tg_table_name = 'posted_replies' then
    if new.body is distinct from d.body then
      raise exception 'Posted text must match the checked draft exactly'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

create trigger approvals_require_checked_draft
  before insert or update of draft_id on public.approvals
  for each row execute function public.require_checked_draft();

create trigger posted_replies_require_checked_draft
  before insert or update of draft_id, body on public.posted_replies
  for each row execute function public.require_checked_draft();

-- ─── Audit log ──────────────────────────────────────────────────────────────
-- Append only. Rows go away only when their organization is deleted.

create table public.audit_log (
  id            bigint generated always as identity primary key,
  org_id        uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  actor_kind    text not null check (actor_kind in ('user', 'system', 'email_link')),
  action        text not null,                           -- e.g. 'approval.approved', 'reply.posted'
  subject_table text,
  subject_id    uuid,
  details       jsonb not null default '{}',
  created_at    timestamptz not null default now()
);

create index audit_log_org_idx on public.audit_log (org_id, created_at desc);
