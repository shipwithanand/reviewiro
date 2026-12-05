-- Give the server (service_role) access to the public tables.
--
-- Supabase projects created after its 2026 Data API change no longer grant
-- anything on public tables to service_role by default. Server routes using
-- SUPABASE_SECRET_KEY then fail with "permission denied" (42501), because
-- bypassing RLS doesn't bypass table privileges.
--
-- The browser roles (anon, authenticated) are unchanged: they keep only the
-- SELECT grants from 20261205000200_row_level_security.sql.

grant usage on schema public to service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions added by later migrations get the same.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- The audit log stays append only, even for the server. The grants above
-- would otherwise give these back.
revoke update, delete, truncate on public.audit_log from service_role;
