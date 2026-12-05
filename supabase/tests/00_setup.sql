-- Test helpers and sample data: two organizations, A and B, with one row in
-- every table. Runs first; the other test files build on it.

create schema tests;
grant usage on schema tests to anon, authenticated, service_role;

create function tests.check(ok boolean, what text) returns void
language plpgsql as $$
begin
  if ok is not true then
    raise exception 'FAILED: %', what;
  end if;
end;
$$;

-- Runs a statement as the current role and fails unless it errors with the
-- expected SQLSTATE (42501 = permission denied, 23514 = check violation, ...).
create function tests.must_fail(statement text, expected_state text, what text) returns void
language plpgsql as $$
begin
  execute statement;
  raise exception 'FAILED: % (statement succeeded)', what;
exception
  when others then
    if sqlerrm like 'FAILED:%' then raise; end if;
    if sqlstate <> expected_state then
      raise exception 'FAILED: % (expected %, got %: %)', what, expected_state, sqlstate, sqlerrm;
    end if;
end;
$$;

-- Acts as a signed-in user, the way Supabase does for a browser request.
create function tests.sign_in_as(user_id uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, false);
  set role authenticated;
end;
$$;

create function tests.sign_out() returns void
language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', false);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated, service_role;

-- ─── Sample data ────────────────────────────────────────────────────────────
-- Ids: a... = organization A, b... = organization B.

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'owner@a.test'),
  ('a0000000-0000-0000-0000-000000000002', 'suggester@a.test'),
  ('b0000000-0000-0000-0000-000000000001', 'owner@b.test'),
  ('c0000000-0000-0000-0000-000000000001', 'stranger@c.test');

insert into public.organizations (id, name, business_type, sign_off) values
  ('a1000000-0000-0000-0000-000000000000', 'Bright Smile Dental', 'dental', 'Dr. Lee and the team'),
  ('b1000000-0000-0000-0000-000000000000', 'Corner Bakery', 'restaurant', 'Sam');

insert into public.members (id, org_id, user_id, role, email) values
  ('a2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001', 'owner', 'owner@a.test'),
  ('a2000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000002', 'suggester', 'suggester@a.test'),
  ('b2000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000001', 'owner', 'owner@b.test');

insert into public.invites (org_id, email, role, token_hash)
select o.id, 'new@' || lower(left(o.name, 1)) || '.test', 'approver', sha256(o.id::text::bytea)
from public.organizations o;

insert into public.google_connections (id, org_id, google_account_id, google_email, refresh_token_encrypted) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'g-a', 'a@gmail.test', 'v1:iv:tag:ciphertext-a'),
  ('b3000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'g-b', 'b@gmail.test', 'v1:iv:tag:ciphertext-b');

insert into public.locations (id, org_id, google_connection_id, google_account_name, google_location_name, title) values
  ('a4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a3000000-0000-0000-0000-000000000000', 'accounts/1', 'locations/1', 'Main St'),
  ('b4000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'b3000000-0000-0000-0000-000000000000', 'accounts/2', 'locations/2', 'Corner');

insert into public.reviews (id, org_id, location_id, google_review_id, reviewer_name, star_rating, comment, review_created_at, status) values
  ('a5000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a4000000-0000-0000-0000-000000000000', 'r-a', 'Pat', 5, 'Great cleaning!', now(), 'awaiting_approval'),
  ('b5000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'b4000000-0000-0000-0000-000000000000', 'r-b', 'Kim', 4, 'Lovely croissants', now(), 'posted');

insert into public.drafts (id, org_id, review_id, body, source, check_passed, check_result, checker_version) values
  ('a6000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000', 'Thank you, Pat!', 'ai', true, '{"ok":true,"issues":[]}', 'test'),
  ('b6000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'b5000000-0000-0000-0000-000000000000', 'Thanks, Kim!', 'ai', true, '{"ok":true,"issues":[]}', 'test');

insert into public.approvals (id, org_id, review_id, draft_id) values
  ('a7000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000', 'a6000000-0000-0000-0000-000000000000');
insert into public.approvals (id, org_id, review_id, draft_id, status, decided_via, decided_at) values
  ('b7000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'b5000000-0000-0000-0000-000000000000', 'b6000000-0000-0000-0000-000000000000', 'approved', 'email', now());

insert into public.approval_tokens (org_id, approval_id, member_id, token_hash) values
  ('a1000000-0000-0000-0000-000000000000', 'a7000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000001', sha256('token-a')),
  ('b1000000-0000-0000-0000-000000000000', 'b7000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-000000000001', sha256('token-b'));

insert into public.posted_replies (org_id, review_id, draft_id, approval_id, body) values
  ('a1000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-000000000000', 'a6000000-0000-0000-0000-000000000000', 'a7000000-0000-0000-0000-000000000000', 'Thank you, Pat!'),
  ('b1000000-0000-0000-0000-000000000000', 'b5000000-0000-0000-0000-000000000000', 'b6000000-0000-0000-0000-000000000000', 'b7000000-0000-0000-0000-000000000000', 'Thanks, Kim!');

insert into public.audit_log (org_id, actor_kind, action) values
  ('a1000000-0000-0000-0000-000000000000', 'system', 'test.seeded'),
  ('b1000000-0000-0000-0000-000000000000', 'system', 'test.seeded');
