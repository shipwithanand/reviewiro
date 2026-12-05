-- Row-level security: each organization sees only its own rows, and the
-- browser can never write.

-- ─── Owner of A sees exactly A's rows in every table ────────────────────────
select tests.sign_in_as('a0000000-0000-0000-0000-000000000001');
do $$
declare
  t text;
  n_a int;
  n_other int;
begin
  foreach t in array array['members', 'invites', 'locations', 'reviews', 'drafts',
                           'approvals', 'posted_replies', 'audit_log'] loop
    execute format('select count(*) filter (where org_id = %L), count(*) filter (where org_id <> %L) from public.%I',
                   'a1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', t)
      into n_a, n_other;
    perform tests.check(n_a > 0, 'owner of A reads A''s ' || t);
    perform tests.check(n_other = 0, 'owner of A cannot read B''s ' || t);
  end loop;

  perform tests.check((select array_agg(name) from public.organizations) = array['Bright Smile Dental'],
                      'owner of A reads only organization A');
  perform tests.check((select count(*) from public.google_connections
                        where id = 'a3000000-0000-0000-0000-000000000000') = 1
                      and (select count(*) from public.google_connections) = 1,
                      'owner of A reads only A''s Google connection status');
  -- Asking for B's rows by id returns nothing.
  perform tests.check(not exists (select 1 from public.reviews where id = 'b5000000-0000-0000-0000-000000000000'),
                      'owner of A cannot fetch B''s review by id');
end $$;
select tests.sign_out();

-- ─── Owner of B sees exactly B's rows ───────────────────────────────────────
select tests.sign_in_as('b0000000-0000-0000-0000-000000000001');
do $$
begin
  perform tests.check((select array_agg(distinct org_id) from public.reviews) = array['b1000000-0000-0000-0000-000000000000'::uuid],
                      'owner of B reads only B''s reviews');
  perform tests.check((select array_agg(distinct org_id) from public.members) = array['b1000000-0000-0000-0000-000000000000'::uuid],
                      'owner of B reads only B''s members');
end $$;
select tests.sign_out();

-- ─── Someone with no organization sees nothing ──────────────────────────────
select tests.sign_in_as('c0000000-0000-0000-0000-000000000001');
do $$
begin
  perform tests.check((select count(*) from public.organizations) = 0, 'stranger reads no organizations');
  perform tests.check((select count(*) from public.reviews) = 0, 'stranger reads no reviews');
  perform tests.check((select count(*) from public.members) = 0, 'stranger reads no members');
end $$;
select tests.sign_out();

-- ─── Only owners read the audit log ─────────────────────────────────────────
select tests.sign_in_as('a0000000-0000-0000-0000-000000000002');
do $$
begin
  perform tests.check((select count(*) from public.reviews) = 1, 'suggester reads their organization''s reviews');
  perform tests.check((select count(*) from public.audit_log) = 0, 'suggester cannot read the audit log');
end $$;
select tests.sign_out();

-- ─── The browser never writes ───────────────────────────────────────────────
select tests.sign_in_as('a0000000-0000-0000-0000-000000000001');
select tests.must_fail($$update public.reviews set status = 'skipped'$$, '42501', 'browser cannot update reviews');
select tests.must_fail($$delete from public.reviews$$, '42501', 'browser cannot delete reviews');
select tests.must_fail($$insert into public.audit_log (org_id, actor_kind, action) values ('a1000000-0000-0000-0000-000000000000', 'user', 'x')$$,
                       '42501', 'browser cannot write the audit log');
select tests.must_fail($$update public.organizations set plan = 'group'$$, '42501', 'browser cannot change its plan');
select tests.must_fail($$insert into public.members (org_id, user_id, role, email) values ('b1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'owner', 'x')$$,
                       '42501', 'browser cannot add itself to another organization');
select tests.must_fail($$update public.approvals set status = 'approved'$$, '42501', 'browser cannot approve directly');

-- ─── Secrets never reach the browser ────────────────────────────────────────
select tests.must_fail($$select refresh_token_encrypted from public.google_connections$$, '42501',
                       'browser cannot read the encrypted Google token');
select tests.must_fail($$select * from public.google_connections$$, '42501',
                       'select * on google_connections is refused, since it includes the token');
select tests.must_fail($$select token_hash from public.invites$$, '42501', 'browser cannot read invite token hashes');
select tests.must_fail($$select * from public.approval_tokens$$, '42501', 'browser cannot read approval tokens');
select tests.must_fail($$select * from public.consume_approval_token(sha256('token-a'))$$, '42501',
                       'browser cannot use an approval token');
select tests.sign_out();

-- ─── Signed-out visitors read nothing ───────────────────────────────────────
set role anon;
select tests.must_fail($$select * from public.reviews$$, '42501', 'anon cannot read reviews');
select tests.must_fail($$select * from public.organizations$$, '42501', 'anon cannot read organizations');
reset role;

-- ─── Every public table has RLS on ──────────────────────────────────────────
do $$
begin
  perform tests.check(not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ), 'every table in public has row-level security enabled');
end $$;
