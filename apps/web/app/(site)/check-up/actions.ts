"use server";

import { headers } from "next/headers";
import { placesFromEnv, siteLimitsFromEnv } from "@/lib/check-up/config";
import { cleanQuery, lookupBusinesses, type BusinessOption } from "@/lib/check-up/service";
import { usageStore } from "@/lib/check-up/usage-store";
import { takeUsage } from "@/lib/check-up/usage";
import { clientIp, hashIp } from "@/lib/waitlist/ip";
import { readSupabaseSecretKey } from "@/lib/supabase/env";

export type LookupState = { options?: BusinessOption[]; message?: string };

/** Step 1 of the check-up: find the business on Google. */
export async function findBusinessesAction(query: string): Promise<LookupState> {
  const text = cleanQuery(query, 120);
  if (!text) return { message: "Type your business name and town, like “Maple Street Bistro Naperville”." };
  const places = placesFromEnv();
  if (!places) return { message: "The check-up isn't switched on yet. Please try again soon." };

  try {
    const ipHash = hashIp(clientIp(await headers()), readSupabaseSecretKey() ?? "check-up");
    const usage = await takeUsage(usageStore(), "lookup", ipHash, siteLimitsFromEnv().lookup);
    if (!usage.ok) return { message: tooBusy(usage.reason) };
    const options = await lookupBusinesses(places, text);
    if (options.length === 0) return { options, message: "We couldn't find that on Google. Try adding your town, or the name as it shows on Google Maps." };
    return { options };
  } catch (error) {
    console.error("Check-up lookup failed:", error);
    return { message: "Google didn't answer just now. Please try again in a minute." };
  }
}

function tooBusy(reason: "visitor" | "visitor-day" | "site" | "month"): string {
  if (reason === "visitor") return "That's a lot of searches from one place. Please try again in an hour.";
  if (reason === "visitor-day") return "That's a lot of searches from one place today. Please come back tomorrow.";
  if (reason === "month") return "Free check-ups are full for this month. They open again on the 1st.";
  return "The free check-up is very busy today. Please try again tomorrow.";
}
