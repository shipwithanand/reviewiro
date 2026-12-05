-- Approving a reply with approve_reply(). Rolled back at the end, so the
-- other test files see the sample data unchanged.
begin;

-- The browser can't call it.
select tests.sign_in_as('a0000000-0000-0000-0000-000000000001');
select tests.must_fail($$
  select public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000',
                              'a6000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'app')
$$, '42501', 'a signed-in user cannot call approve_reply directly');
select tests.sign_out();

set role service_role;

-- Approving the draft that is waiting: the pending approval becomes approved.
do $$
declare
  v_id uuid;
begin
  v_id := public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000',
                               'a6000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'email');
  perform tests.check(v_id = 'a7000000-0000-0000-0000-000000000000', 'approves the approval that was waiting');
  perform tests.check((select status from public.approvals where id = v_id) = 'approved', 'approval is approved');
  perform tests.check((select decided_via from public.approvals where id = v_id) = 'email', 'records how it was approved');
  perform tests.check((select status from public.reviews where id = 'a5000000-0000-0000-0000-000000000000') = 'approved',
                      'review waits to post');
  perform tests.check((select inbox_tab from public.reviews where id = 'a5000000-0000-0000-0000-000000000000') = 'replied',
                      'an approved reply shows under Replied');
  perform tests.check(not exists (select 1 from public.approval_tokens where approval_id = v_id and used_at is null),
                      'old approval links stop working');
  perform tests.check(exists (select 1 from public.audit_log where action = 'approval.approved' and subject_id = v_id
                                                             and actor_kind = 'email_link'),
                      'writes the audit log');

  -- A second tap does nothing.
  perform tests.check(public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000',
                                           'a6000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'app') is null,
                      'approving twice returns null');
  perform tests.check((select count(*) from public.approvals where review_id = 'a5000000-0000-0000-0000-000000000000') = 1,
                      'approving twice makes no second approval');
end $$;

-- An owner's own edit replaces the AI draft that was waiting.
reset role;
insert into public.reviews (id, org_id, location_id, google_review_id, star_rating, review_created_at, status)
values ('a5000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000000',
        'a4000000-0000-0000-0000-000000000000', 'r-a9', 4, now(), 'awaiting_approval');
insert into public.drafts (id, org_id, review_id, body, source, check_passed, check_result, checker_version) values
  ('a6000000-0000-0000-0000-000000000091', 'a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
   'Thank you!', 'ai', true, '{"ok":true,"issues":[]}', 'test'),
  ('a6000000-0000-0000-0000-000000000092', 'a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
   'Thank you so much!', 'human', true, '{"ok":true,"issues":[]}', 'test'),
  ('a6000000-0000-0000-0000-000000000093', 'a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
   'See you at your next cleaning!', 'human', false, '{"ok":false,"issues":[]}', 'test');
insert into public.approvals (id, org_id, review_id, draft_id) values
  ('a7000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000000',
   'a5000000-0000-0000-0000-000000000009', 'a6000000-0000-0000-0000-000000000091');
set role service_role;

select tests.must_fail($$
  select public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
                              'a6000000-0000-0000-0000-000000000093', 'a0000000-0000-0000-0000-000000000001', 'app')
$$, '23514', 'a draft that failed the checker cannot be approved');

select tests.must_fail($$
  select public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
                              'a6000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'app')
$$, '23503', 'a draft for another review cannot be approved');

do $$
declare
  v_id uuid;
begin
  -- The failed attempt above rolled back, so the AI draft is still waiting.
  perform tests.check((select status from public.approvals where id = 'a7000000-0000-0000-0000-000000000009') = 'pending',
                      'a refused approval changes nothing');

  v_id := public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
                               'a6000000-0000-0000-0000-000000000092', 'a0000000-0000-0000-0000-000000000001', 'app');
  perform tests.check(v_id <> 'a7000000-0000-0000-0000-000000000009', 'records a new approval for the edit');
  perform tests.check((select status from public.approvals where id = 'a7000000-0000-0000-0000-000000000009') = 'expired',
                      'the AI draft that was waiting expires');
  perform tests.check((select draft_id from public.approvals where id = v_id) = 'a6000000-0000-0000-0000-000000000092',
                      'the edit is what was approved');
end $$;

-- A reply Google held can be fixed and approved again.
reset role;
update public.reviews set status = 'held' where id = 'a5000000-0000-0000-0000-000000000009';
set role service_role;
select tests.check(public.approve_reply('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000009',
                                        'a6000000-0000-0000-0000-000000000091', 'a0000000-0000-0000-0000-000000000001', 'app')
                   is not null, 'a held reply can be fixed and approved again');
reset role;

rollback;
