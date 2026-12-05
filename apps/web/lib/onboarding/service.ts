/**
 * Saving onboarding answers. The server actions call these after checking
 * the form; these check who is asking and what they may change.
 *
 * The database is behind OnboardingStore, so the rules here are tested with
 * an in-memory store (service.test.ts) and run for real with Supabase
 * (supabase-store.ts).
 */

import type { Industry, ReplyTone } from "@reviewiro/core";
import type { BusinessInput, RepliesInput } from "./forms";
import type { OnboardingState } from "./steps";

export interface SignedInUser {
  id: string;
  email: string;
  displayName: string | null;
}

export interface OrganizationPatch {
  name?: string;
  business_type?: Industry;
  tone?: ReplyTone;
  sign_off?: string | null;
  phone?: string | null;
  onboarding_completed_at?: string;
}

export interface OnboardingStore {
  /** The user's organization and role, or null before onboarding creates one. */
  findState(userId: string): Promise<OnboardingState | null>;
  /** Creates the organization with the user as owner, in one step. Returns its id. */
  createOrganization(input: {
    user: SignedInUser;
    name: string;
    businessType: Industry;
  }): Promise<string>;
  updateOrganization(orgId: string, patch: OrganizationPatch): Promise<void>;
  updateMemberAlerts(orgId: string, userId: string, emailAlerts: boolean): Promise<void>;
  audit(orgId: string, userId: string, action: string, details?: Record<string, unknown>): Promise<void>;
}

export type SaveResult = { ok: true; orgId: string } | { ok: false; reason: "not_owner" | "business_first" };

/** Step 1: create the organization, or update its name and type if it exists. */
export async function saveBusiness(
  store: OnboardingStore,
  user: SignedInUser,
  input: BusinessInput,
): Promise<SaveResult> {
  const state = await store.findState(user.id);

  if (!state) {
    const orgId = await store.createOrganization({ user, name: input.businessName, businessType: input.businessType });
    return { ok: true, orgId };
  }

  if (state.role !== "owner") return { ok: false, reason: "not_owner" };

  const previousType = state.businessType;
  await store.updateOrganization(state.orgId, { name: input.businessName, business_type: input.businessType });
  if (previousType && previousType !== input.businessType) {
    await store.audit(state.orgId, user.id, "organization.business_type_changed", {
      from: previousType,
      to: input.businessType,
    });
  }
  return { ok: true, orgId: state.orgId };
}

/** Step 2: tone, sign-off, phone and alerts. Finishes setup the first time. */
export async function saveReplies(
  store: OnboardingStore,
  user: SignedInUser,
  input: RepliesInput,
  now: Date = new Date(),
): Promise<SaveResult> {
  const state = await store.findState(user.id);
  if (!state || !state.businessType) return { ok: false, reason: "business_first" };
  if (state.role !== "owner") return { ok: false, reason: "not_owner" };

  const firstTime = !state.completed;
  const patch: OrganizationPatch = { tone: input.tone, sign_off: input.signOff, phone: input.phone };
  if (firstTime) patch.onboarding_completed_at = now.toISOString();

  await store.updateOrganization(state.orgId, patch);
  await store.updateMemberAlerts(state.orgId, user.id, input.emailAlerts);
  if (firstTime) await store.audit(state.orgId, user.id, "organization.setup_completed");
  return { ok: true, orgId: state.orgId };
}

// ─── Settings, after setup ────────────────────────────────────────────────

export type ReplyStyleInput = Omit<RepliesInput, "emailAlerts">;

/** Settings page: tone, sign-off and phone. Owner only; leaves alerts and setup alone. */
export async function saveReplyStyle(
  store: OnboardingStore,
  user: SignedInUser,
  input: ReplyStyleInput,
): Promise<SaveResult> {
  const state = await store.findState(user.id);
  if (!state || !state.businessType) return { ok: false, reason: "business_first" };
  if (state.role !== "owner") return { ok: false, reason: "not_owner" };
  await store.updateOrganization(state.orgId, { tone: input.tone, sign_off: input.signOff, phone: input.phone });
  return { ok: true, orgId: state.orgId };
}

/** Settings page: email alerts are each person's own, so any teammate can change theirs. */
export async function saveAlerts(store: OnboardingStore, user: SignedInUser, emailAlerts: boolean): Promise<SaveResult> {
  const state = await store.findState(user.id);
  if (!state) return { ok: false, reason: "business_first" };
  await store.updateMemberAlerts(state.orgId, user.id, emailAlerts);
  return { ok: true, orgId: state.orgId };
}
