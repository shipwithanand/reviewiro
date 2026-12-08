-- The free Google profile check-up on the website.
--
-- Google's Maps terms don't allow storing what the Places API returns, so
-- nothing about the business is kept here except its place ID (which the
-- terms allow). The check-up itself runs fresh every time.

-- 1. Early-access sign-ups from the check-up remember which business was
--    checked, and whether the owner asked for a re-check link in 30 days.
alter table public.waitlist
  add column place_id text check (place_id ~ '^[A-Za-z0-9_-]{10,300}$'),
  add column recheck_requested boolean not null default false;

comment on column public.waitlist.place_id is 'Google place ID of the business checked in the free check-up, if any.';
comment on column public.waitlist.recheck_requested is 'Owner asked for a link to re-check their profile in 30 days.';

-- 2. Each check-up costs money (Google bills per call), so the server counts
--    them to limit one visitor and the whole site. Only a one-way hash of
--    the visitor's address is kept, and old rows can be deleted any time.
create table public.check_up_usage (
  id         bigint generated always as identity primary key,
  -- "lookup" finds the business; "check" runs the check-up.
  kind       text not null check (kind in ('lookup', 'check')),
  ip_hash    text check (length(ip_hash) <= 64),
  created_at timestamptz not null default now()
);

comment on table public.check_up_usage is 'Counts free check-up calls for rate limits. Server only.';

create index check_up_usage_ip_idx on public.check_up_usage (ip_hash, kind, created_at);
create index check_up_usage_created_idx on public.check_up_usage (kind, created_at);

alter table public.check_up_usage enable row level security;
revoke all on public.check_up_usage from public, anon, authenticated;
grant select, insert, delete on public.check_up_usage to service_role;
