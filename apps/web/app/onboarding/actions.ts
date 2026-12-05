"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { parseBusinessForm, parseRepliesForm } from "@/lib/onboarding/forms";
import { saveBusiness, saveReplies, type SaveResult } from "@/lib/onboarding/service";
import { ONBOARDING_PATHS } from "@/lib/onboarding/steps";
import { supabaseOnboardingStore } from "@/lib/onboarding/supabase-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface StepState {
  errors?: Record<string, string | undefined>;
  message?: string;
}

const NOT_OWNER = "Only the owner can change these settings. Ask them to make the change.";

/** Step 1: business name and type. Creates the organization the first time. */
export async function saveBusinessAction(_prev: StepState, form: FormData): Promise<StepState> {
  const session = await requireSession();
  const parsed = parseBusinessForm(form);
  if (!parsed.ok) return { errors: parsed.errors };

  let result: SaveResult;
  try {
    result = await saveBusiness(supabaseOnboardingStore(createSupabaseAdminClient()), session.user, parsed.value);
  } catch (error) {
    console.error(error);
    return { message: "We couldn't save that just now. Please try again." };
  }
  if (!result.ok) return { message: NOT_OWNER };
  redirect(ONBOARDING_PATHS.replies);
}

/** Step 2: tone, sign-off, phone for unhappy reviews, and alerts. Finishes setup. */
export async function saveRepliesAction(_prev: StepState, form: FormData): Promise<StepState> {
  const session = await requireSession();
  const industry = session.state?.businessType;
  if (!industry) redirect(ONBOARDING_PATHS.business);

  const parsed = parseRepliesForm(form, industry);
  if (!parsed.ok) return { errors: parsed.errors };

  let result: SaveResult;
  try {
    result = await saveReplies(supabaseOnboardingStore(createSupabaseAdminClient()), session.user, parsed.value);
  } catch (error) {
    console.error(error);
    return { message: "We couldn't save that just now. Please try again." };
  }
  if (!result.ok) {
    if (result.reason === "business_first") redirect(ONBOARDING_PATHS.business);
    return { message: NOT_OWNER };
  }
  redirect(ONBOARDING_PATHS.done);
}
