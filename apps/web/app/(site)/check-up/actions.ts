"use server";

import { headers } from "next/headers";
import { placesFromEnv, dailyLimitFromEnv } from "@/lib/check-up/config";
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
    // Finding the business is cheaper than a check-up, so it gets 4 times the daily room.
    const daily = dailyLimitFromEnv();
    const usage = await takeUsage(usageStore(), "lookup", ipHash, { sitePerDay: daily ? daily * 4 : undefined });
    if (!usage.ok) return { message: tooBusy(usage.reason) };
    const options = await lookupBusinesses(places, text);
    if (options.length === 0) return { options, message: "We couldn't find that on Google. Try adding your town, or the name as it shows on Google Maps." };
    return { options };
  } catch (error) {
    console.error("Check-up lookup failed:", error);
    return { message: "Google didn't answer just now. Please try again in a minute." };
  }
}

function tooBusy(reason: "visitor" | "site"): string {
  return reason === "visitor"
    ? "That's a lot of searches from one place. Please try again in an hour."
    : "The free check-up is very busy today. Please try again tomorrow.";
}
