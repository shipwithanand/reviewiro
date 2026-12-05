-- The small part of Supabase the migrations depend on, so they can be
-- tested on plain Postgres without Docker or a Supabase project.
-- Not a migration: Supabase already provides all of this.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text
);

-- Same as Supabase's auth.uid(): the "sub" claim of the request's JWT.
create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claims', true)::jsonb ->> 'sub'
    ),
    ''
  )::uuid;
$$;

grant usage on schema public to anon, authenticated;

-- Worst case for the browser roles: the old default of granting everything,
-- which the RLS migration has to take back.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;

-- service_role gets no default grants on public, matching Supabase projects
-- created since the 2026 Data API change. 20261205000600_service_role_grants.sql
-- grants what the server needs.
