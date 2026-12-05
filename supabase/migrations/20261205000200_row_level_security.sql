-- Row-level security.
--
-- The rule: the browser (anon and authenticated roles) can only SELECT, and
-- only rows of organizations the signed-in user belongs to. It can never
-- insert, update or delete. All writes go through server routes that use the
-- service role, which bypasses RLS.
--
-- Secrets never reach the browser at all: the encrypted Google refresh token,
-- invite token hashes and approval link tokens are not granted to it.

-- ─── Helper ─────────────────────────────────────────────────────────────────
-- Lives in a schema the Data API doesn't expose. SECURITY DEFINER so the
-- policy on members can use it without recursing into itself.

create schema if not exists private;
grant usage on schema private to authenticated;

create function private.my_org_ids() returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select org_id from public.members where user_id = (select auth.uid());
$$;

create function private.my_owner_org_ids() returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select org_id from public.members where user_id = (select auth.uid()) and role = 'owner';
$$;

revoke all on function private.my_org_ids() from public;
revoke all on function private.my_owner_org_ids() from public;
grant execute on function private.my_org_ids() to authenticated;
grant execute on function private.my_owner_org_ids() to authenticated;

-- Server only.
revoke all on function public.consume_approval_token(bytea) from public, anon, authenticated;
grant execute on function public.consume_approval_token(bytea) to service_role;

-- ─── Privileges ─────────────────────────────────────────────────────────────
-- Supabase grants everything on public tables to anon and authenticated by
-- default. Take it all back, then grant SELECT table by table.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

grant select on
  public.organizations,
  public.members,
  public.locations,
  public.reviews,
  public.drafts,
  public.approvals,
  public.posted_replies,
  public.audit_log
to authenticated;

-- Everything except the encrypted refresh token.
grant select (id, org_id, google_account_id, google_email, scopes, status, last_error,
              connected_by, created_at, updated_at)
  on public.google_connections to authenticated;

-- Everything except the token hash.
grant select (id, org_id, email, role, invited_by, expires_at, accepted_at, created_at)
  on public.invites to authenticated;

-- approval_tokens: no browser access at all.

-- The audit log is append only, even for the server.
revoke update, delete, truncate on public.audit_log from service_role;

-- ─── Policies ───────────────────────────────────────────────────────────────

alter table public.organizations      enable row level security;
alter table public.members            enable row level security;
alter table public.invites            enable row level security;
alter table public.google_connections enable row level security;
alter table public.locations          enable row level security;
alter table public.reviews            enable row level security;
alter table public.drafts             enable row level security;
alter table public.approvals          enable row level security;
alter table public.approval_tokens    enable row level security;  -- no policies: server only
alter table public.posted_replies     enable row level security;
alter table public.audit_log          enable row level security;

create policy "Members read their organization"
  on public.organizations for select to authenticated
  using (id in (select private.my_org_ids()));

create policy "Members read their teammates"
  on public.members for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's invites"
  on public.invites for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's Google connections"
  on public.google_connections for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's locations"
  on public.locations for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's reviews"
  on public.reviews for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's drafts"
  on public.drafts for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's approvals"
  on public.approvals for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Members read their organization's posted replies"
  on public.posted_replies for select to authenticated
  using (org_id in (select private.my_org_ids()));

create policy "Owners read their organization's audit log"
  on public.audit_log for select to authenticated
  using (org_id in (select private.my_owner_org_ids()));
