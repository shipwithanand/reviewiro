/**
 * Reads the "Get early access" form. Runs on the server, so nothing here
 * trusts the browser. Errors are written for the owner, in plain words.
 */

import { INDUSTRIES, type Industry } from "@reviewiro/core";
import { isPlaceId } from "@reviewiro/google";
import { normalizeEmail } from "../onboarding/forms";
import { HONEYPOT_FIELD, WAITLIST_SOURCES, type WaitlistSource } from "./constants";

export { HONEYPOT_FIELD, WAITLIST_SOURCES, type WaitlistSource };

export interface WaitlistInput {
  email: string;
  businessName: string | null;
  businessType: Industry | null;
  source: WaitlistSource;
  /** From the free check-up: the Google place ID of the business checked (IDs are all we keep). */
  placeId?: string | null;
  /** From the free check-up: send a link to check again in 30 days. */
  recheckRequested?: boolean;
}

export type WaitlistField = "email" | "businessName" | "businessType";

export type ParsedWaitlist =
  | { ok: true; value: WaitlistInput }
  /** A bot filled in the hidden field. Looks like success, saves nothing. */
  | { ok: true; spam: true }
  | { ok: false; errors: Partial<Record<WaitlistField, string>> };

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isIndustry(value: string): value is Industry {
  return Object.hasOwn(INDUSTRIES, value);
}

export function parseWaitlistForm(form: FormData): ParsedWaitlist {
  if (text(form, HONEYPOT_FIELD)) return { ok: true, spam: true };

  const errors: Partial<Record<WaitlistField, string>> = {};
  const email = normalizeEmail(text(form, "email"));
  const businessName = text(form, "businessName").replace(/\s+/g, " ");
  const businessType = text(form, "businessType");

  if (!email) errors.email = "Enter an email address like you@yourbusiness.com.";
  if (businessName.length > 120) errors.businessName = "Keep the business name under 120 characters.";
  if (businessType && !isIndustry(businessType)) errors.businessType = "Pick a business type from the list.";
  if (!email || errors.businessName || errors.businessType) return { ok: false, errors };

  const source = text(form, "source");
  const placeId = text(form, "placeId");
  return {
    ok: true,
    value: {
      email,
      businessName: businessName || null,
      businessType: businessType && isIndustry(businessType) ? businessType : null,
      source: (WAITLIST_SOURCES as readonly string[]).includes(source) ? (source as WaitlistSource) : "early-access",
      placeId: isPlaceId(placeId) ? placeId : null,
      recheckRequested: isPlaceId(placeId) && text(form, "recheck") === "yes",
    },
  };
}
