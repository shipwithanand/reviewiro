import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@reviewiro/db";
import type { OnboardingStore } from "./service";
import type { OnboardingState } from "./steps";

type Admin = SupabaseClient<Database>;

/** Reads a user's organization and role. Works with either client. */
export async function readOnboardingState(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<OnboardingState | null> {
  const { data, error } = await supabase
    .from("members")
    .select("org_id, role, organizations!inner(business_type, onboarding_completed_at)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the organization: ${error.message}`);
  if (!data) return null;
  return {
    orgId: data.org_id,
    role: data.role,
    businessType: data.organizations.business_type,
    completed: data.organizations.onboarding_completed_at !== null,
  };
}

/** The real store: writes with the secret key, after service.ts has checked the user. */
export function supabaseOnboardingStore(admin: Admin): OnboardingStore {
  return {
    findState: (userId) => readOnboardingState(admin, userId),

    async createOrganization({ user, name, businessType }) {
      const { data, error } = await admin.rpc("create_organization", {
        p_user_id: user.id,
        p_email: user.email,
        p_display_name: user.displayName ?? "",
        p_name: name,
        p_business_type: businessType,
      });
      if (error || !data) throw new Error(`Couldn't create the organization: ${error?.message ?? "no id"}`);
      return data;
    },

    async updateOrganization(orgId, patch) {
      const { error } = await admin.from("organizations").update(patch).eq("id", orgId);
      if (error) throw new Error(`Couldn't save the organization: ${error.message}`);
    },

    async updateMemberAlerts(orgId, userId, emailAlerts) {
      const { error } = await admin
        .from("members")
        .update({ email_alerts: emailAlerts })
        .eq("org_id", orgId)
        .eq("user_id", userId);
      if (error) throw new Error(`Couldn't save alerts: ${error.message}`);
    },

    async audit(orgId, userId, action, details = {}) {
      const { error } = await admin.from("audit_log").insert({
        org_id: orgId,
        actor_user_id: userId,
        actor_kind: "user",
        action,
        subject_table: "organizations",
        subject_id: orgId,
        details: details as Json,
      });
      if (error) throw new Error(`Couldn't write the audit log: ${error.message}`);
    },
  };
}

export interface OrgSettings {
  name: string;
  businessType: Database["public"]["Enums"]["business_type"] | null;
  tone: Database["public"]["Enums"]["reply_tone"];
  signOff: string | null;
  phone: string | null;
  emailAlerts: boolean;
}

/** What the owner picked so far, to fill in the forms. Read as the user, through row-level security. */
export async function readOrgSettings(
  supabase: SupabaseClient<Database>,
  orgId: string,
  userId: string,
): Promise<OrgSettings> {
  const [org, member] = await Promise.all([
    supabase.from("organizations").select("name, business_type, tone, sign_off, phone").eq("id", orgId).single(),
    supabase.from("members").select("email_alerts").eq("org_id", orgId).eq("user_id", userId).single(),
  ]);
  if (org.error) throw new Error(`Couldn't read the organization: ${org.error.message}`);
  return {
    name: org.data.name,
    businessType: org.data.business_type,
    tone: org.data.tone,
    signOff: org.data.sign_off,
    phone: org.data.phone,
    emailAlerts: member.data?.email_alerts ?? true,
  };
}
