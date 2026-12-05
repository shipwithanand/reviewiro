-- The waitlist: only the server can read or write it, and emails are stored
-- once, in lowercase.

-- ─── The browser can't touch it, signed in or not ──────────────────────────
do $$
declare
  r text;
  privilege text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    foreach privilege in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE'] loop
      perform tests.check(not has_table_privilege(r, 'public.waitlist', privilege),
                          r || ' cannot ' || lower(privilege) || ' the waitlist');
    end loop;
  end loop;
  perform tests.check((select relrowsecurity from pg_class where oid = 'public.waitlist'::regclass),
                      'row-level security is on for the waitlist');
end $$;

set role anon;
select tests.must_fail($$insert into public.waitlist (email) values ('sneaky@example.com')$$, '42501',
                       'a visitor cannot add to the waitlist directly');
select tests.must_fail($$select * from public.waitlist$$, '42501', 'a visitor cannot list the waitlist');
reset role;

-- ─── The server can ────────────────────────────────────────────────────────
set role service_role;
insert into public.waitlist (email, business_name, business_type, source, ip_hash)
values ('owner@maplegrove.test', 'Maple Grove Dental', 'dental', 'home', 'abc123');
insert into public.waitlist (email) values ('owner@maplegrove.test') on conflict (email) do nothing;
do $$
begin
  perform tests.check((select count(*) from public.waitlist where email = 'owner@maplegrove.test') = 1,
                      'a repeat sign-up is ignored');
end $$;
select tests.must_fail($$insert into public.waitlist (email) values ('Owner@MapleGrove.test')$$, '23514',
                       'emails must be stored lowercase');
select tests.must_fail($$insert into public.waitlist (email) values ('not-an-email')$$, '23514',
                       'the email needs an @');
select tests.must_fail($$insert into public.waitlist (email, business_type) values ('a@b.test', 'spaceship')$$, '22P02',
                       'business type must be one of the known types');
delete from public.waitlist;
reset role;
