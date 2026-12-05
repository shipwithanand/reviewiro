import { beforeEach, describe, expect, it } from "vitest";
import type { RepliesInput } from "./forms";
import {
  type OnboardingStore,
  type OrganizationPatch,
  saveAlerts,
  saveBusiness,
  saveReplies,
  saveReplyStyle,
  type SignedInUser,
} from "./service";
import type { OnboardingState } from "./steps";

/** In-memory stand-in for the database. */
class FakeStore implements OnboardingStore {
  states = new Map<string, OnboardingState>();
  orgs = new Map<string, OrganizationPatch & { name: string }>();
  alerts = new Map<string, boolean>();
  auditLog: { orgId: string; action: string; details?: Record<string, unknown> }[] = [];
  created = 0;

  async findState(userId: string) {
    return this.states.get(userId) ?? null;
  }
  async createOrganization({ user, name, businessType }: { user: SignedInUser; name: string; businessType: OnboardingState["businessType"] & string }) {
    const orgId = `org-${++this.created}`;
    this.orgs.set(orgId, { name, business_type: businessType });
    this.states.set(user.id, { orgId, role: "owner", businessType, completed: false });
    return orgId;
  }
  async updateOrganization(orgId: string, patch: OrganizationPatch) {
    this.orgs.set(orgId, { ...this.orgs.get(orgId)!, ...patch });
    for (const state of this.states.values()) {
      if (state.orgId !== orgId) continue;
      if (patch.business_type) state.businessType = patch.business_type;
      if (patch.onboarding_completed_at) state.completed = true;
    }
  }
  async updateMemberAlerts(orgId: string, userId: string, emailAlerts: boolean) {
    this.alerts.set(`${orgId}:${userId}`, emailAlerts);
  }
  async audit(orgId: string, _userId: string, action: string, details?: Record<string, unknown>) {
    this.auditLog.push({ orgId, action, details });
  }
}

const priya: SignedInUser = { id: "u1", email: "priya@maple.test", displayName: "Priya Shah" };
const replies: RepliesInput = { tone: "warm", signOff: "The team", phone: "(555) 014-2290", emailAlerts: true };

let store: FakeStore;
beforeEach(() => {
  store = new FakeStore();
});

describe("step 1: the business", () => {
  it("creates the organization the first time", async () => {
    const result = await saveBusiness(store, priya, { businessName: "Maple Grove Dental", businessType: "dental" });
    expect(result).toEqual({ ok: true, orgId: "org-1" });
    expect(store.orgs.get("org-1")).toMatchObject({ name: "Maple Grove Dental", business_type: "dental" });
  });

  it("updates the same organization when the owner comes back", async () => {
    await saveBusiness(store, priya, { businessName: "Maple Grove Dental", businessType: "dental" });
    await saveBusiness(store, priya, { businessName: "Maple Grove Family Dental", businessType: "medical" });
    expect(store.created).toBe(1);
    expect(store.orgs.get("org-1")).toMatchObject({ name: "Maple Grove Family Dental", business_type: "medical" });
  });

  it("writes a change of business type to the audit log, since it changes the rules", async () => {
    await saveBusiness(store, priya, { businessName: "M", businessType: "dental" });
    await saveBusiness(store, priya, { businessName: "M", businessType: "restaurant" });
    expect(store.auditLog).toEqual([
      { orgId: "org-1", action: "organization.business_type_changed", details: { from: "dental", to: "restaurant" } },
    ]);
  });

  it("doesn't let a teammate change the business", async () => {
    store.states.set("u2", { orgId: "org-9", role: "approver", businessType: "dental", completed: true });
    const result = await saveBusiness(store, { ...priya, id: "u2" }, { businessName: "Mine now", businessType: "other" });
    expect(result).toEqual({ ok: false, reason: "not_owner" });
    expect(store.orgs.size).toBe(0);
  });
});

describe("step 2: replies", () => {
  it("needs the business step first", async () => {
    expect(await saveReplies(store, priya, replies)).toEqual({ ok: false, reason: "business_first" });
  });

  it("saves the settings and finishes setup once", async () => {
    await saveBusiness(store, priya, { businessName: "Maple Grove Dental", businessType: "dental" });
    const now = new Date("2026-12-05T12:00:00Z");
    expect(await saveReplies(store, priya, replies, now)).toEqual({ ok: true, orgId: "org-1" });
    expect(store.orgs.get("org-1")).toMatchObject({
      tone: "warm",
      sign_off: "The team",
      phone: "(555) 014-2290",
      onboarding_completed_at: now.toISOString(),
    });
    expect(store.alerts.get("org-1:u1")).toBe(true);

    await saveReplies(store, priya, { ...replies, tone: "brief" }, new Date("2026-12-06T12:00:00Z"));
    expect(store.orgs.get("org-1")).toMatchObject({ tone: "brief", onboarding_completed_at: now.toISOString() });
    expect(store.auditLog.filter((entry) => entry.action === "organization.setup_completed")).toHaveLength(1);
  });

  it("doesn't let a teammate change how replies sound", async () => {
    store.states.set("u2", { orgId: "org-9", role: "suggester", businessType: "dental", completed: true });
    expect(await saveReplies(store, { ...priya, id: "u2" }, replies)).toEqual({ ok: false, reason: "not_owner" });
  });
});

describe("settings page", () => {
  const done = { orgId: "org-1", role: "owner" as const, businessType: "dental" as const, completed: true };

  it("lets the owner change how replies sound without touching alerts or setup", async () => {
    store.states.set("u1", { ...done });
    store.orgs.set("org-1", { name: "Maple", onboarding_completed_at: "2026-12-01T00:00:00Z" });
    store.alerts.set("org-1:u1", false);
    const result = await saveReplyStyle(store, priya, { tone: "brief", signOff: null, phone: null });
    expect(result).toEqual({ ok: true, orgId: "org-1" });
    expect(store.orgs.get("org-1")).toMatchObject({
      tone: "brief",
      sign_off: null,
      phone: null,
      onboarding_completed_at: "2026-12-01T00:00:00Z",
    });
    expect(store.alerts.get("org-1:u1")).toBe(false);
    expect(store.auditLog).toEqual([]);
  });

  it("doesn't let a teammate change how replies sound", async () => {
    store.states.set("u2", { ...done, role: "approver" });
    const result = await saveReplyStyle(store, { ...priya, id: "u2" }, { tone: "brief", signOff: null, phone: null });
    expect(result).toEqual({ ok: false, reason: "not_owner" });
    expect(store.orgs.size).toBe(0);
  });

  it("lets anyone on the team turn their own email alerts on or off", async () => {
    store.states.set("u2", { ...done, role: "suggester" });
    expect(await saveAlerts(store, { ...priya, id: "u2" }, false)).toEqual({ ok: true, orgId: "org-1" });
    expect(store.alerts.get("org-1:u2")).toBe(false);
    expect(store.alerts.has("org-1:u1")).toBe(false);
  });

  it("needs an organization before saving alerts", async () => {
    expect(await saveAlerts(store, priya, true)).toEqual({ ok: false, reason: "business_first" });
  });
});

