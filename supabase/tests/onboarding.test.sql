-- Onboarding: create_organization(). Runs in a transaction that is rolled
-- back, so the other test files see only the sample data from 00_setup.sql.

begin;

insert into auth.users (id, email) values ('d0000000-0000-0000-0000-000000000001', 'priya@maple.test');

-- ─── Only the server can call it ────────────────────────────────────────────
do $$
declare
  fn constant text := 'public.create_organization(uuid, text, text, text, public.business_type)';
begin
  perform tests.check(not has_function_privilege('anon', fn, 'execute'), 'anon cannot execute create_organization');
  perform tests.check(not has_function_privilege('authenticated', fn, 'execute'), 'signed-in users cannot execute create_organization');
  perform tests.check(has_function_privilege('service_role', fn, 'execute'), 'the server can execute create_organization');
end;
$$;

select tests.sign_in_as('d0000000-0000-0000-0000-000000000001');
select tests.must_fail($$
  select public.create_organization('d0000000-0000-0000-0000-000000000001', 'priya@maple.test', 'Priya', 'Mine', 'dental')
$$, '42501', 'a signed-in browser cannot create an organization directly');
select tests.sign_out();

set role anon;
select tests.must_fail($$
  select public.create_organization('d0000000-0000-0000-0000-000000000001', 'priya@maple.test', 'Priya', 'Mine', 'dental')
$$, '42501', 'a signed-out browser cannot create an organization');
reset role;

-- ─── The server creates the organization and its owner together ─────────────
set role service_role;
create temp table created as
  select public.create_organization(
    'd0000000-0000-0000-0000-000000000001', ' Priya@Maple.test ', 'Priya Shah', '  Maple Grove Dental ', 'dental'
  ) as org_id;
reset role;

do $$
declare
  v_org public.organizations;
  v_member public.members;
begin
  select o.* into v_org from public.organizations o join created c on c.org_id = o.id;
  perform tests.check(v_org.name = 'Maple Grove Dental', 'the business name is trimmed');
  perform tests.check(v_org.business_type = 'dental', 'the business type is saved');
  perform tests.check(v_org.onboarding_completed_at is null, 'setup is not complete yet');
  perform tests.check(v_org.tone = 'warm', 'tone starts as warm');

  select m.* into v_member from public.members m join created c on c.org_id = m.org_id;
  perform tests.check(v_member.user_id = 'd0000000-0000-0000-0000-000000000001', 'the user is a member');
  perform tests.check(v_member.role = 'owner', 'the user is the owner');
  perform tests.check(v_member.email = 'priya@maple.test', 'the email is trimmed and lowercased');
  perform tests.check(v_member.display_name = 'Priya Shah', 'the display name is saved');
  perform tests.check(v_member.email_alerts, 'email alerts start on');

  perform tests.check(
    exists (select 1 from public.audit_log a join created c on c.org_id = a.org_id
            where a.action = 'organization.created'),
    'creating an organization is written to the audit log');
end;
$$;

-- ─── A second call returns the same organization ────────────────────────────
set role service_role;
do $$
begin
  perform tests.check(
    public.create_organization('d0000000-0000-0000-0000-000000000001', 'priya@maple.test', 'Priya', 'Another', 'restaurant')
      = (select org_id from created),
    'a double submit returns the organization the user already has');
  perform tests.check(
    (select count(*) from public.members where user_id = 'd0000000-0000-0000-0000-000000000001') = 1,
    'a double submit does not make a second membership');
end;
$$;
reset role;

-- ─── The new owner can read their organization, and only theirs ─────────────
select tests.sign_in_as('d0000000-0000-0000-0000-000000000001');
do $$
begin
  perform tests.check((select count(*) from public.organizations) = 1, 'the new owner sees exactly one organization');
  perform tests.check((select name from public.organizations) = 'Maple Grove Dental', 'it is their own');
end;
$$;
select tests.must_fail($$
  update public.organizations set onboarding_completed_at = now()
$$, '42501', 'the browser cannot mark setup complete');
select tests.sign_out();

rollback;
