import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readOnboardingState } from "@/lib/onboarding/supabase-store";
import type { SignedInUser } from "@/lib/onboarding/service";
import type { OnboardingState } from "@/lib/onboarding/steps";

export function toSignedInUser(user: User): SignedInUser {
  const meta = user.user_metadata ?? {};
  const name = [meta.full_name, meta.name].find((value) => typeof value === "string" && value.trim());
  return { id: user.id, email: user.email ?? "", displayName: (name as string | undefined)?.trim() ?? null };
}

export interface Session {
  user: SignedInUser;
  /** Sign-up details from the email form, kept in the user's metadata until onboarding uses them. */
  signUpBusinessName: string | null;
  state: OnboardingState | null;
}

/**
 * The signed-in user and where they are in setup, or a redirect to sign in.
 * getUser() asks Supabase to confirm the session, so a forged cookie fails.
 */
export async function requireSession(): Promise<Session> {
  await connection(); // always per request, never prerendered
  if (!isSupabaseConfigured()) redirect("/sign-in?error=not_set_up");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/sign-in");

  const businessName = data.user.user_metadata?.business_name;
  return {
    user: toSignedInUser(data.user),
    signUpBusinessName: typeof businessName === "string" && businessName.trim() ? businessName.trim() : null,
    state: await readOnboardingState(supabase, data.user.id),
  };
}
