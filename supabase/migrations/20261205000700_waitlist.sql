-- The early-access waitlist from the website.
--
-- Only the server writes and reads it (through the "Get early access" form's
-- server action, with the secret key). The browser roles get nothing at all:
-- signed-out visitors must not be able to list who signed up.

create table public.waitlist (
  id            uuid primary key default gen_random_uuid(),
  -- Stored lowercase, so the same person can't sign up twice with different
  -- capitals. The unique constraint lets the server ignore repeat sign-ups.
  email         text not null unique
                check (email = lower(email) and length(email) <= 254 and email like '%_@_%'),
  business_name text check (length(business_name) <= 120),
  business_type public.business_type,
  -- Which page the form was on, e.g. "home" or "pricing".
  source        text check (length(source) <= 40),
  -- A one-way hash of the visitor's IP address, only for rate limiting.
  ip_hash       text check (length(ip_hash) <= 64),
  created_at    timestamptz not null default now()
);

comment on table public.waitlist is 'Early-access sign-ups from the website. Server only.';

-- Rate limiting counts recent sign-ups from one address.
create index waitlist_ip_hash_created_at_idx on public.waitlist (ip_hash, created_at);

-- Row-level security on with no policies: the browser roles can't see a row
-- even if a grant slipped through.
alter table public.waitlist enable row level security;

revoke all on public.waitlist from public, anon, authenticated;
-- New Supabase projects don't grant tables to the server by default
-- (see 20261205000600_service_role_grants.sql), so grant it here too.
grant select, insert, update, delete on public.waitlist to service_role;
