-- The inbox and one-tap approval.
--
--   1. 'approved' reviews show in the Replied tab.
--   2. approve_reply() approves a checked draft in one transaction, from the
--      app or from an email link.

-- ─── Inbox tabs ─────────────────────────────────────────────────────────────
-- A generated column's expression can't be changed in place on Postgres 15,
-- so drop it and add it back with 'approved' in the Replied tab.

drop index public.reviews_inbox_idx;
alter table public.reviews drop column inbox_tab;
alter table public.reviews add column inbox_tab text generated always as (
  case
    when status in ('needs_reply', 'awaiting_approval') then 'needs_reply'
    when status = 'held' or (status = 'had_reply' and existing_reply_risky) then 'needs_fix'
    when status in ('approved', 'posted', 'live', 'had_reply') then 'replied'
    else null                                           -- skipped
  end
) stored;
create index reviews_inbox_idx on public.reviews (org_id, inbox_tab, review_created_at desc);

-- ─── Approving a reply ──────────────────────────────────────────────────────
-- Approves one draft for its review:
--   - expires any other approval still waiting for this review (an older draft),
--   - approves the waiting approval for this draft, or records a new one,
--   - uses up every approval link sent for it, so old emails stop working,
--   - moves the review to 'approved' (waiting to post) and writes the audit log.
--
-- Returns the approval id, or null when the review already has an approved
-- or posted reply (a double tap, or two people approving at once).
-- The draft must have passed checkReply(): require_checked_draft() refuses it otherwise.
-- Who may approve is checked by the server before it calls this.

create function public.approve_reply(
  p_org_id   uuid,
  p_review_id uuid,
  p_draft_id uuid,
  p_user_id  uuid,
  p_via      public.decision_channel
) returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_status      public.review_status;
  v_approval_id uuid;
begin
  -- Lock the review so two approvals can't race.
  select status into v_status
    from public.reviews
   where id = p_review_id and org_id = p_org_id
     for update;

  if not found then
    raise exception 'Review % not found', p_review_id using errcode = 'no_data_found';
  end if;

  if v_status in ('approved', 'posted', 'live') then
    return null;
  end if;

  if not exists (
    select 1 from public.drafts
     where id = p_draft_id and review_id = p_review_id and org_id = p_org_id
  ) then
    raise exception 'Draft % is not for review %', p_draft_id, p_review_id using errcode = 'foreign_key_violation';
  end if;

  update public.approvals
     set status = 'expired', note = 'Replaced by a newer reply'
   where review_id = p_review_id and status = 'pending' and draft_id <> p_draft_id;

  update public.approvals
     set status = 'approved', decided_by = p_user_id, decided_via = p_via, decided_at = now()
   where review_id = p_review_id and draft_id = p_draft_id and status = 'pending'
  returning id into v_approval_id;

  if v_approval_id is null then
    insert into public.approvals (org_id, review_id, draft_id, status, requested_by, decided_by, decided_via, decided_at)
    values (p_org_id, p_review_id, p_draft_id, 'approved', p_user_id, p_user_id, p_via, now())
    returning id into v_approval_id;
  end if;

  update public.approval_tokens
     set used_at = now()
   where used_at is null
     and approval_id in (select id from public.approvals where review_id = p_review_id);

  update public.reviews set status = 'approved' where id = p_review_id;

  insert into public.audit_log (org_id, actor_user_id, actor_kind, action, subject_table, subject_id, details)
  values (p_org_id, p_user_id, case p_via when 'email' then 'email_link' else 'user' end,
          'approval.approved', 'approvals', v_approval_id,
          jsonb_build_object('review_id', p_review_id, 'draft_id', p_draft_id));

  return v_approval_id;
end;
$$;

-- Server only.
revoke all on function public.approve_reply(uuid, uuid, uuid, uuid, public.decision_channel)
  from public, anon, authenticated;
grant execute on function public.approve_reply(uuid, uuid, uuid, uuid, public.decision_channel)
  to service_role;
