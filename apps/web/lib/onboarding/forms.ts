/**
 * Reads and checks the sign-up and onboarding forms. Runs on the server, in
 * the server actions, so nothing here trusts the browser.
 *
 * Every error is written for the owner, in plain words.
 */

import { checkReply, INDUSTRIES, type Industry, type ReplyTone } from "@reviewiro/core";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type Parsed<T, K extends string> = { ok: true; value: T } | { ok: false; errors: FieldErrors<K> };

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function checked(form: FormData, name: string): boolean {
  const value = form.get(name);
  return value === "on" || value === "true" || value === "1";
}

// ─── Email ────────────────────────────────────────────────────────────────

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

// ─── Sign in and sign up ──────────────────────────────────────────────────

export interface SignInInput {
  email: string;
}

export function parseSignInForm(form: FormData): Parsed<SignInInput, "email"> {
  const email = normalizeEmail(text(form, "email"));
  if (!email) return { ok: false, errors: { email: "Enter an email address like you@yourbusiness.com." } };
  return { ok: true, value: { email } };
}

export interface SignUpInput {
  email: string;
  fullName: string;
  businessName: string;
}

export function parseSignUpForm(form: FormData): Parsed<SignUpInput, "email" | "fullName" | "businessName"> {
  const errors: FieldErrors<"email" | "fullName" | "businessName"> = {};
  const email = normalizeEmail(text(form, "email"));
  const fullName = text(form, "fullName");
  const businessName = text(form, "businessName");

  if (!fullName) errors.fullName = "Add your name.";
  else if (fullName.length > 80) errors.fullName = "Keep your name under 80 characters.";
  if (!businessName) errors.businessName = "Add your business name.";
  else if (businessName.length > 120) errors.businessName = "Keep the business name under 120 characters.";
  if (!email) errors.email = "Enter an email address like you@yourbusiness.com.";

  if (Object.keys(errors).length > 0 || !email) return { ok: false, errors };
  return { ok: true, value: { email, fullName, businessName } };
}

// ─── Step 1: the business ─────────────────────────────────────────────────

export interface BusinessInput {
  businessName: string;
  businessType: Industry;
}

export function isIndustry(value: string): value is Industry {
  return Object.hasOwn(INDUSTRIES, value);
}

export function parseBusinessForm(form: FormData): Parsed<BusinessInput, "businessName" | "businessType"> {
  const errors: FieldErrors<"businessName" | "businessType"> = {};
  const businessName = text(form, "businessName");
  const businessType = text(form, "businessType");

  if (!businessName) errors.businessName = "Add your business name, as customers know it.";
  else if (businessName.length > 120) errors.businessName = "Keep the business name under 120 characters.";
  if (!isIndustry(businessType)) errors.businessType = "Pick the kind of business closest to yours.";

  if (Object.keys(errors).length > 0 || !isIndustry(businessType)) return { ok: false, errors };
  return { ok: true, value: { businessName, businessType } };
}

// ─── Step 2: how replies sound ────────────────────────────────────────────

export interface RepliesInput {
  tone: ReplyTone;
  signOff: string | null;
  /** The only phone number a reply may include, for unhappy reviewers. Null when not used. */
  phone: string | null;
  emailAlerts: boolean;
}

const TONES: readonly ReplyTone[] = ["warm", "professional", "brief"];

/** Accepts the ways people write US and international numbers. */
export function normalizePhone(raw: string): string | null {
  const phone = raw.trim().replace(/\s+/g, " ");
  if (!/^\+?[\d\s().-]+$/.test(phone)) return null;
  const digits = phone.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15 ? phone : null;
}

/**
 * Why a sign-off breaks the rules for this kind of business, or null if it's fine.
 * The sign-off ends every reply, so it has to pass checkReply() like the reply does.
 */
export function signOffProblem(signOff: string | null, industry: Industry, phone: string | null): string | null {
  if (!signOff?.trim()) return null;
  const result = checkReply(signOff, { industry, business: { phones: phone ? [phone] : [] } });
  return result.issues.find((issue) => issue.severity === "block")?.message ?? null;
}

export function parseRepliesForm(
  form: FormData,
  industry: Industry,
): Parsed<RepliesInput, "tone" | "signOff" | "phone"> {
  const errors: FieldErrors<"tone" | "signOff" | "phone"> = {};
  const tone = text(form, "tone") as ReplyTone;
  const signOff = text(form, "signOff").replace(/^[—–-]\s*/, "") || null;
  const inviteCall = checked(form, "inviteCall");
  const rawPhone = text(form, "phone");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;

  if (!TONES.includes(tone)) errors.tone = "Pick how your replies should sound.";

  if (rawPhone && !phone) errors.phone = "Enter a phone number like (555) 014-2290.";
  else if (inviteCall && !phone) errors.phone = "Add the number unhappy reviewers should call, or untick the box.";

  if (signOff && signOff.length > 80) {
    errors.signOff = "Keep the sign-off under 80 characters.";
  } else if (signOff) {
    const problem = signOffProblem(signOff, industry, phone);
    if (problem) errors.signOff = `This sign-off can't be used: ${problem}`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { tone, signOff, phone: inviteCall ? phone : null, emailAlerts: checked(form, "emailAlerts") },
  };
}
