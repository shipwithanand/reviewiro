-- Data rules the server can rely on.

-- ─── Rows can't cross organizations ─────────────────────────────────────────
select tests.must_fail($$
  insert into public.reviews (org_id, location_id, google_review_id, star_rating, review_created_at)
  values ('b1000000-0000-0000-0000-000000000000', 'a4000000-0000-0000-0000-000000000000', 'x', 5, now())
$$, '23503', 'a review cannot point at another organization''s location');

select tests.must_fail($$
  insert into public.approval_tokens (org_id, approval_id, member_id, token_hash)
  values ('a1000000-0000-0000-0000-000000000000', 'a7000000-0000-0000-0000-000000000000',
          'b2000000-0000-0000-0000-000000000001', sha256('cross'))
$$, '23503', 'an approval link cannot be sent to another organization''s member');

-- ─── The checker is the guarantee ───────────────────────────────────────────
insert into public.reviews (id, org_id, location_id, google_review_id, star_rating, comment, review_created_at)
values ('a5000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000000',
        'a4000000-0000-0000-0000-000000000000', 'r-a2', 2, 'Billing was confusing', now());
insert into public.drafts (id, org_id, review_id, body, source, check_passed, check_result, checker_version)
values ('a6000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000000',
        'a5000000-0000-0000-0000-000000000002', 'Sorry about your insurance claim', 'human', false,
        '{"ok":false,"issues":[{"rule":"health-billing","severity":"block"}]}', 'test');

select tests.must_fail($$
  insert into public.approvals (org_id, review_id, draft_id)
  values ('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000002', 'a6000000-0000-0000-0000-000000000002')
$$, '23514', 'a draft that failed the checker cannot be sent for approval');

select tests.must_fail($$
  insert into public.posted_replies (org_id, review_id, draft_id, body)
  values ('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000002', 'a6000000-0000-0000-0000-000000000002',
          'Sorry about your insurance claim')
$$, '23514', 'a draft that failed the checker cannot be posted');

select tests.must_fail($$
  insert into public.posted_replies (org_id, review_id, draft_id, body)
  values ('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000', 'a6000000-0000-0000-0000-000000000000',
          'Thank you, Pat! Your crown looks great.')
$$, '23514', 'posted text must be exactly the checked draft');

-- ─── One pending approval per review ────────────────────────────────────────
insert into public.drafts (id, org_id, review_id, body, source, check_passed, check_result, checker_version)
values ('a6000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000000',
        'a5000000-0000-0000-0000-000000000000', 'Thanks so much, Pat!', 'human', true, '{"ok":true,"issues":[]}', 'test');
select tests.must_fail($$
  insert into public.approvals (org_id, review_id, draft_id)
  values ('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000', 'a6000000-0000-0000-0000-000000000003')
$$, '23505', 'only one approval can be pending per review');

select tests.must_fail($$
  update public.approvals set status = 'approved' where id = 'a7000000-0000-0000-0000-000000000000'
$$, '23514', 'an approval needs a time and channel when decided');

-- ─── Approval links: single use, 24 hours ───────────────────────────────────
set role service_role;
do $$
begin
  perform tests.check((select count(*) from public.consume_approval_token(sha256('token-a'))) = 1,
                      'a fresh approval link works once');
  perform tests.check((select count(*) from public.consume_approval_token(sha256('token-a'))) = 0,
                      'the same link does not work twice');
  perform tests.check((select count(*) from public.consume_approval_token(sha256('never-issued'))) = 0,
                      'an unknown link does nothing');
end $$;
reset role;

insert into public.approval_tokens (org_id, approval_id, member_id, token_hash, created_at, expires_at)
values ('a1000000-0000-0000-0000-000000000000', 'a7000000-0000-0000-0000-000000000000',
        'a2000000-0000-0000-0000-000000000001', sha256('old-token'), now() - interval '25 hours', now() - interval '1 hour');
set role service_role;
select tests.check((select count(*) from public.consume_approval_token(sha256('old-token'))) = 0,
                   'an expired link does nothing');
reset role;

select tests.must_fail($$
  insert into public.approval_tokens (org_id, approval_id, member_id, token_hash, expires_at)
  values ('a1000000-0000-0000-0000-000000000000', 'a7000000-0000-0000-0000-000000000000',
          'a2000000-0000-0000-0000-000000000001', sha256('long-token'), now() + interval '48 hours')
$$, '23514', 'a link cannot last longer than 24 hours');

-- ─── Google tokens must be encrypted ────────────────────────────────────────
select tests.must_fail($$
  insert into public.google_connections (org_id, google_account_id, google_email, refresh_token_encrypted)
  values ('a1000000-0000-0000-0000-000000000000', 'g-raw', 'raw@gmail.test', '1//0gPlainRefreshToken')
$$, '23514', 'a plain Google refresh token is refused');

-- ─── Inbox tabs ─────────────────────────────────────────────────────────────
do $$
begin
  perform tests.check((select inbox_tab from public.reviews where id = 'a5000000-0000-0000-0000-000000000000') = 'needs_reply',
                      'awaiting approval shows under Needs reply');
  perform tests.check((select inbox_tab from public.reviews where id = 'b5000000-0000-0000-0000-000000000000') = 'replied',
                      'posted shows under Replied');
end $$;
update public.reviews set status = 'held' where id = 'b5000000-0000-0000-0000-000000000000';
update public.reviews set status = 'had_reply', existing_reply = 'Glad your root canal went well!', existing_reply_risky = true
 where id = 'a5000000-0000-0000-0000-000000000002';
do $$
begin
  perform tests.check((select inbox_tab from public.reviews where id = 'b5000000-0000-0000-0000-000000000000') = 'needs_fix',
                      'held by Google shows under Needs a fix');
  perform tests.check((select inbox_tab from public.reviews where id = 'a5000000-0000-0000-0000-000000000002') = 'needs_fix',
                      'a risky old reply shows under Needs a fix');
end $$;

-- ─── Audit log is append only ───────────────────────────────────────────────
set role service_role;
select tests.must_fail($$update public.audit_log set action = 'edited'$$, '42501', 'server cannot edit the audit log');
select tests.must_fail($$delete from public.audit_log$$, '42501', 'server cannot delete from the audit log');
insert into public.audit_log (org_id, actor_kind, action) values ('a1000000-0000-0000-0000-000000000000', 'system', 'test.appended');
reset role;

-- Deleting an organization (account deletion) still removes everything it owns.
delete from public.organizations where id = 'b1000000-0000-0000-0000-000000000000';
do $$
begin
  perform tests.check(not exists (select 1 from public.audit_log where org_id = 'b1000000-0000-0000-0000-000000000000'),
                      'deleting an organization removes its audit log');
  perform tests.check(not exists (select 1 from public.reviews where org_id = 'b1000000-0000-0000-0000-000000000000'),
                      'deleting an organization removes its reviews');
end $$;
