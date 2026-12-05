"use server";

import { redirect } from "next/navigation";
import { parseSignInForm, parseSignUpForm } from "@/lib/onboarding/forms";
import { appUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface EmailLinkState {
  /** Set once the link is on its way. */
  sentTo?: string;
  errors?: Partial<Record<"email" | "fullName" | "businessName", string>>;
  /** Anything that isn't about one field. */
  message?: string;
}

const NOT_SET_UP = "Sign-in isn't switched on yet. Please try again soon.";

function callbackUrl(): string {
  return `${appUrl()}/auth/callback?next=/onboarding`;
}

/** Sign in, or sign up with only an email: Supabase makes the account on first use. */
export async function sendSignInLink(_prev: EmailLinkState, form: FormData): Promise<EmailLinkState> {
  const parsed = parseSignInForm(form);
  if (!parsed.ok) return { errors: parsed.errors };
  if (!isSupabaseConfigured()) return { message: NOT_SET_UP };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.value.email,
    options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true },
  });
  if (error) return { message: friendlyAuthError(error.message) };
  return { sentTo: parsed.value.email };
}

/** Sign up: the name and business name ride along in the user's metadata until onboarding saves them. */
export async function sendSignUpLink(_prev: EmailLinkState, form: FormData): Promise<EmailLinkState> {
  const parsed = parseSignUpForm(form);
  if (!parsed.ok) return { errors: parsed.errors };
  if (!isSupabaseConfigured()) return { message: NOT_SET_UP };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.value.email,
    options: {
      emailRedirectTo: callbackUrl(),
      shouldCreateUser: true,
      data: { full_name: parsed.value.fullName, business_name: parsed.value.businessName },
    },
  });
  if (error) return { message: friendlyAuthError(error.message) };
  return { sentTo: parsed.value.email };
}

export async function signInWithGoogle(): Promise<void> {
  if (!isSupabaseConfigured()) redirect("/sign-in?error=not_set_up");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(), queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/sign-in?error=google");
  redirect(data.url);
}

function friendlyAuthError(message: string): string {
  if (/rate limit|too many|seconds/i.test(message)) {
    return "We just sent you a link. Please wait a minute before asking for another.";
  }
  return "We couldn't send the link just now. Please try again in a minute.";
}
