-- Sign-up and onboarding.
--
-- A new owner signs in, then onboarding:
--   1. creates their organization with a name and business type
--      (create_organization, below), then
--   2. saves tone, sign-off, phone and alerts, and marks setup complete.
--
-- Both steps run in server routes with the service role, like every other write.

alter table public.organizations
  add column onboarding_completed_at timestamptz;   -- null until the owner finishes setup

-- Creates an organization and makes the user its owner, in one transaction,
-- so there is never an organization without an owner. A user can belong to
-- one organization for now; a second call (a double click, a second tab)
-- returns the organization they already have instead of making another.
create function public.create_organization(
  p_user_id       uuid,
  p_email         text,
  p_display_name  text,
  p_name          text,
  p_business_type public.business_type
) returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_org_id uuid;
begin
  -- Serialize calls for the same user so two tabs can't both create one.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select org_id into v_org_id from public.members where user_id = p_user_id limit 1;
  if v_org_id is not null then
    return v_org_id;
  end if;

  insert into public.organizations (name, business_type)
  values (trim(p_name), p_business_type)
  returning id into v_org_id;

  insert into public.members (org_id, user_id, role, display_name, email)
  values (v_org_id, p_user_id, 'owner', nullif(trim(p_display_name), ''), lower(trim(p_email)));

  insert into public.audit_log (org_id, actor_user_id, actor_kind, action, subject_table, subject_id)
  values (v_org_id, p_user_id, 'user', 'organization.created', 'organizations', v_org_id);

  return v_org_id;
end;
$$;

-- Server only. Postgres lets PUBLIC execute new functions by default.
revoke all on function public.create_organization(uuid, text, text, text, public.business_type)
  from public, anon, authenticated;
grant execute on function public.create_organization(uuid, text, text, text, public.business_type)
  to service_role;
