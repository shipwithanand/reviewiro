"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { parseBusinessForm, parseRepliesForm, signOffProblem } from "@/lib/onboarding/forms";
import { saveAlerts, saveBusiness, saveReplyStyle, type SaveResult } from "@/lib/onboarding/service";
import { homePath } from "@/lib/onboarding/steps";
import { readOrgSettings, supabaseOnboardingStore } from "@/lib/onboarding/supabase-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface SettingsState {
  errors?: Record<string, string | undefined>;
  /** Something went wrong with the whole form. */
  message?: string;
  /** Shown next to the Save button after a save. */
  saved?: string;
  /** A heads-up after saving, such as a sign-off that no longer fits the rules. */
  notice?: string;
}

const NOT_OWNER = "Only the owner can change this. Ask them to make the change.";
const TRY_AGAIN = "We couldn't save that just now. Please try again.";

async function run(save: () => Promise<SaveResult>): Promise<SaveResult | "error"> {
  try {
    return await save();
  } catch (error) {
    console.error(error);
    return "error";
  }
}

/** Business name and kind of business. The kind sets the reply rules. */
export async function saveBusinessSettingsAction(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { user, state } = await requireSession();
  if (!state) redirect(homePath(state));
  const parsed = parseBusinessForm(form);
  if (!parsed.ok) return { errors: parsed.errors };

  const admin = createSupabaseAdminClient();
  const result = await run(() => saveBusiness(supabaseOnboardingStore(admin), user, parsed.value));
  if (result === "error") return { message: TRY_AGAIN };
  if (!result.ok) return { message: NOT_OWNER };

  revalidatePath("/", "layout");
  // A new kind of business brings new rules. The sign-off ends every reply, so check it again.
  const settings = await readOrgSettings(admin, state.orgId, user.id);
  const problem = signOffProblem(settings.signOff, parsed.value.businessType, settings.phone);
  return {
    saved: "Saved ✓",
    notice: problem
      ? `Your sign-off doesn't fit the new rules: ${problem} Please change it under "How replies sound".`
      : undefined,
  };
}

/** Tone, sign-off and the phone number for unhappy reviewers. */
export async function saveReplyStyleAction(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { user, state } = await requireSession();
  if (!state?.businessType) redirect(homePath(state));
  const parsed = parseRepliesForm(form, state.businessType);
  if (!parsed.ok) return { errors: parsed.errors };

  const { emailAlerts: _, ...style } = parsed.value;
  const result = await run(() => saveReplyStyle(supabaseOnboardingStore(createSupabaseAdminClient()), user, style));
  if (result === "error") return { message: TRY_AGAIN };
  if (!result.ok) return { message: NOT_OWNER };

  revalidatePath("/settings");
  return { saved: "Saved ✓ New drafts will use this." };
}

/** Each person's own email alerts. */
export async function saveAlertsAction(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { user } = await requireSession();
  const on = form.get("emailAlerts") === "on";
  const result = await run(() => saveAlerts(supabaseOnboardingStore(createSupabaseAdminClient()), user, on));
  if (result === "error") return { message: TRY_AGAIN };
  if (!result.ok) return { message: TRY_AGAIN };

  revalidatePath("/settings");
  return { saved: on ? "Saved ✓ We'll email you new reviews." : "Saved ✓ We won't email you new reviews." };
}
