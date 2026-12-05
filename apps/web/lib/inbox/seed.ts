import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHECKER_VERSION, type CheckReplyResult } from "@reviewiro/core";
import type { Database, Json } from "@reviewiro/db";
import { checkFor, type InboxDeps, requestApproval } from "./service";
import { fillSample, sampleSetFor } from "./samples";
import { toLocation, toOrg } from "./supabase-store";

type Admin = SupabaseClient<Database>;

/** Development only: REVIEWIRO_SAMPLE_REVIEWS=1, which npm run dev:fake sets. */
export function sampleReviewsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.REVIEWIRO_SAMPLE_REVIEWS === "1" && env.NODE_ENV !== "production";
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

/**
 * Fills an empty organization with sample locations and reviews, as if
 * Google had synced them, and emails approval links for the newest ones.
 * Does nothing if the organization already has a location.
 */
export async function seedSampleReviews(admin: Admin, deps: InboxDeps, orgId: string): Promise<void> {
  const existing = await admin.from("locations").select("id").eq("org_id", orgId).limit(1);
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data.length > 0) return;

  const orgRow = await admin.from("organizations").select("*").eq("id", orgId).single();
  if (orgRow.error) throw new Error(orgRow.error.message);
  const org = toOrg(orgRow.data);
  if (!org.industry) return;
  const set = sampleSetFor(org.industry);
  const fill = (text: string) => fillSample(text, org.phone);
  const withSignOff = (text: string) => (org.signOff?.trim() ? `${text}\n\n${org.signOff.trim()}` : text);

  const locations = await admin
    .from("locations")
    .insert(
      set.locations.map((title, i) => ({
        org_id: orgId,
        title,
        google_account_name: "accounts/sample",
        google_location_name: `locations/sample-${i + 1}`,
      })),
    )
    .select("*");
  if (locations.error) throw new Error(locations.error.message);
  const locs = set.locations.map((title) => toLocation(locations.data.find((l) => l.title === title)!));

  let n = 0;
  async function addReview(input: {
    name: string | null;
    stars: number;
    text: string | null;
    age: number;
    location: 0 | 1;
    status: Database["public"]["Enums"]["review_status"];
    existingReply?: string;
    existingCheck?: CheckReplyResult;
  }) {
    n += 1;
    const { data, error } = await admin
      .from("reviews")
      .insert({
        org_id: orgId,
        location_id: locs[input.location]!.id,
        google_review_id: `sample-${n}`,
        reviewer_name: input.name,
        star_rating: input.stars,
        comment: input.text,
        review_created_at: hoursAgo(input.age),
        status: input.status,
        existing_reply: input.existingReply ?? null,
        existing_reply_risky: !!input.existingCheck && !input.existingCheck.ok,
        existing_reply_check: (input.existingCheck ?? null) as unknown as Json,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  }

  async function addDraft(reviewId: string, body: string, source: "ai" | "safe_rewrite", location: 0 | 1) {
    const check = checkFor(body, org, locs[location]!);
    const { data, error } = await admin
      .from("drafts")
      .insert({
        org_id: orgId,
        review_id: reviewId,
        body,
        source,
        check_passed: check.ok,
        check_result: check as unknown as Json,
        checker_version: CHECKER_VERSION,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: data.id, ok: check.ok };
  }

  // Needs reply. The newest ones get an approval email, like new reviews would.
  for (const sample of set.needsReply) {
    const reviewId = await addReview({ ...sample, status: "needs_reply" });
    const body = sample.blocked ? fill(sample.draft) : withSignOff(fill(sample.draft));
    const draft = await addDraft(reviewId, body, "ai", sample.location);
    if (sample.email && draft.ok) await requestApproval(deps, orgId, reviewId, draft.id, null);
  }

  // Held by Google: what we sent, Google's reason, and a suggested fix.
  for (const sample of set.held) {
    const reviewId = await addReview({ ...sample, status: "held" });
    const sent = await addDraft(reviewId, fill(sample.sent), "ai", sample.location);
    const posted = await admin.from("posted_replies").insert({
      org_id: orgId,
      review_id: reviewId,
      draft_id: sent.id,
      body: fill(sample.sent),
      posted_at: hoursAgo(sample.age - 1),
      state: "held",
      policy_violation: { reason: sample.reason } as Json,
    });
    if (posted.error) throw new Error(posted.error.message);
    await addDraft(reviewId, fill(sample.suggestion), "safe_rewrite", sample.location);
  }

  // Risky replies posted before Reviewiro, found by the one-time audit.
  for (const sample of set.risky) {
    const check = checkFor(sample.sent, org, locs[sample.location]!);
    const reviewId = await addReview({ ...sample, status: "had_reply", existingReply: sample.sent, existingCheck: check });
    await addDraft(reviewId, fill(sample.suggestion), "safe_rewrite", sample.location);
  }

  // Replied: one approved and waiting for Google, the rest live or from before.
  const owner = await admin.from("members").select("user_id").eq("org_id", orgId).eq("role", "owner").limit(1).single();
  for (const sample of set.replied) {
    if (sample.state === "had_reply") {
      await addReview({ ...sample, status: "had_reply", existingReply: sample.reply });
      continue;
    }
    const reviewId = await addReview({ ...sample, status: "needs_reply" });
    const draft = await addDraft(reviewId, withSignOff(fill(sample.reply)), "ai", sample.location);
    const approved = await admin.rpc("approve_reply", {
      p_org_id: orgId,
      p_review_id: reviewId,
      p_draft_id: draft.id,
      p_user_id: owner.data?.user_id ?? "",
      p_via: "email",
    });
    if (approved.error) throw new Error(approved.error.message);
    if (sample.state === "live") {
      await admin.from("posted_replies").insert({
        org_id: orgId,
        review_id: reviewId,
        draft_id: draft.id,
        approval_id: approved.data,
        body: withSignOff(fill(sample.reply)),
        posted_at: hoursAgo(sample.age - 2),
        state: "live",
      });
      await admin.from("reviews").update({ status: "live" }).eq("id", reviewId);
    }
  }
}
