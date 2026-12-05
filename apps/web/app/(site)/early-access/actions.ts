"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { emailSenderFromEnv } from "@reviewiro/email";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { readSupabaseSecretKey } from "@/lib/supabase/env";
import { site } from "@/lib/site";
import { parseWaitlistForm, type WaitlistField } from "@/lib/waitlist/form";
import { clientIp, hashIp } from "@/lib/waitlist/ip";
import { waitlistNotice } from "@/lib/waitlist/notify";
import { joinWaitlist } from "@/lib/waitlist/service";
import { supabaseWaitlistStore } from "@/lib/waitlist/supabase-store";

export interface WaitlistState {
  joined?: boolean;
  errors?: Partial<Record<WaitlistField, string>>;
  message?: string;
  /** What was typed, so a mistake doesn't wipe the form. */
  values?: { email: string; businessName: string; businessType: string };
}

function typed(form: FormData): NonNullable<WaitlistState["values"]> {
  const get = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.slice(0, 254) : "";
  };
  return { email: get("email"), businessName: get("businessName"), businessType: get("businessType") };
}

/** The "Get early access" form. Saves the sign-up; repeats and bots get the same friendly answer. */
export async function joinWaitlistAction(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  const parsed = parseWaitlistForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values: typed(form) };
  if ("spam" in parsed) return { joined: true };

  try {
    const ipHash = hashIp(clientIp(await headers()), readSupabaseSecretKey() ?? "");
    const result = await joinWaitlist(supabaseWaitlistStore(createSupabaseAdminClient()), parsed.value, { ipHash });
    if (!result.ok) {
      return { values: typed(form), message: "That's a lot of sign-ups from one place. Please try again in an hour." };
    }

    // Optional heads-up to the team. Off unless WAITLIST_NOTIFY_EMAIL is set,
    // and it never holds up or breaks the visitor's sign-up.
    const notifyTo = process.env.WAITLIST_NOTIFY_EMAIL?.trim();
    if (result.added && notifyTo) {
      after(() =>
        emailSenderFromEnv()(waitlistNotice(notifyTo, parsed.value)).catch((error) =>
          console.error("Waitlist notice not sent:", error),
        ),
      );
    }
    return { joined: true };
  } catch (error) {
    console.error(error);
    return { values: typed(form), message: `We couldn't save that just now. Please try again, or email ${site.emails.hello}.` };
  }
}
