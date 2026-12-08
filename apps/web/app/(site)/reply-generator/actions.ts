"use server";

import { headers } from "next/headers";
import { placesFromEnv, siteLimitsFromEnv } from "@/lib/check-up/config";
import { cleanQuery, lookupBusinesses, type BusinessOption } from "@/lib/check-up/service";
import { takeUsage, type UsageKind } from "@/lib/check-up/usage";
import { usageStore } from "@/lib/check-up/usage-store";
import { replyModelFromEnv } from "@/lib/reply-generator/config";
import { type BusinessReviews, draftReplies, loadReviews, readDraftInput } from "@/lib/reply-generator/service";
import { readSupabaseSecretKey } from "@/lib/supabase/env";
import { clientIp, hashIp } from "@/lib/waitlist/ip";

type Reason = "visitor" | "visitor-day" | "site" | "month";

async function take(kind: UsageKind) {
  const ipHash = hashIp(clientIp(await headers()), readSupabaseSecretKey() ?? "check-up");
  return takeUsage(usageStore(), kind, ipHash, siteLimitsFromEnv()[kind]);
}

export type FindState = { options?: BusinessOption[]; message?: string };

/** Step 1: find the business on Google (shares the check-up's lookup budget). */
export async function findBusinessesAction(query: string): Promise<FindState> {
  const text = cleanQuery(query, 120);
  if (!text) return { message: "Type your business name and town, like “Maple Street Bistro Naperville”." };
  const places = placesFromEnv();
  if (!places) return { message: "Finding businesses isn't switched on yet. Paste a review instead." };
  try {
    const usage = await take("lookup");
    if (!usage.ok) return { message: busy(usage.reason, "searches") };
    const options = await lookupBusinesses(places, text);
    if (options.length === 0) return { options, message: "We couldn't find that on Google. Try adding your town, or paste a review instead." };
    return { options };
  } catch (error) {
    console.error("Reply generator lookup failed:", error);
    return { message: "Google didn't answer just now. Please try again in a minute." };
  }
}

export type ReviewsState = { data?: BusinessReviews; message?: string };

/** Step 2: the business's reviews from Google. */
export async function loadReviewsAction(placeId: string): Promise<ReviewsState> {
  const places = placesFromEnv();
  if (!places) return { message: "Finding businesses isn't switched on yet. Paste a review instead." };
  try {
    const usage = await take("reviews");
    if (!usage.ok) return { message: busy(usage.reason, "review lookups") };
    const data = await loadReviews(places, placeId);
    if (!data) return { message: "We couldn't open that business on Google. Try searching again." };
    return { data };
  } catch (error) {
    console.error("Reply generator reviews failed:", error);
    return { message: "Google didn't answer just now. Please try again in a minute." };
  }
}

export type DraftState = { replies?: string[]; message?: string };

/** Step 3: a reply for each review, in one Claude call. */
export async function draftRepliesAction(input: unknown): Promise<DraftState> {
  const parsed = readDraftInput(input);
  if (!parsed) return { message: "Something in that request didn't look right. Please refresh and try again." };
  const model = replyModelFromEnv();
  if (!model) return { message: "The reply writer isn't switched on yet. Please try again soon." };
  try {
    const usage = await take("reply");
    if (!usage.ok) return { message: busy(usage.reason, "replies") };
    const replies = await draftReplies(model, parsed);
    if (!replies) return { message: "We couldn't write those replies just now. Please try again." };
    return { replies };
  } catch (error) {
    console.error("Reply generator drafting failed:", error);
    return { message: "We couldn't write those replies just now. Please try again in a minute." };
  }
}

function busy(reason: Reason, what: string): string {
  if (reason === "visitor") return `That's a lot of ${what} from one place. Please try again in an hour.`;
  if (reason === "visitor-day") return `You've used today's 10 free ${what}. Come back tomorrow, or get early access to have every review drafted for you.`;
  if (reason === "month") return "The free tool is full for this month. It opens again on the 1st.";
  return "The free tool is very busy today. Please try again tomorrow.";
}
