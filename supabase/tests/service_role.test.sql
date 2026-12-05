-- The server (service_role) can read and write every table, except that the
-- audit log stays append only. The browser grants are checked in rls.test.sql.

set role service_role;
do $$
declare
  t text;
  privilege text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    foreach privilege in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE'] loop
      if t = 'audit_log' and privilege in ('UPDATE', 'DELETE') then
        perform tests.check(not has_table_privilege('service_role', 'public.' || t, privilege),
                            'server cannot ' || lower(privilege) || ' audit_log');
      else
        perform tests.check(has_table_privilege('service_role', 'public.' || t, privilege),
                            'server can ' || lower(privilege) || ' ' || t);
      end if;
    end loop;
  end loop;

  -- A real read and write, the way a server route would do them.
  perform tests.check((select count(*) from public.organizations) > 0, 'server reads organizations');
  update public.organizations set tone = tone where id = 'a1000000-0000-0000-0000-000000000000';
  insert into public.audit_log (org_id, actor_kind, action)
  values ('a1000000-0000-0000-0000-000000000000', 'system', 'test.server_write');
end $$;
select tests.must_fail($$delete from public.audit_log$$, '42501', 'server cannot delete from the audit log');
reset role;
