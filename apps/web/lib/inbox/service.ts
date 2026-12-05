/**
 * The approval rules: who may approve, what gets checked, and what happens
 * after. Server only, through InboxStore, so every rule here has a test in
 * service.test.ts.
 *
 * The checker is the guarantee: every approval runs checkReply() again on
 * the exact text, with the business's current settings, right before it is
 * approved. The database refuses unchecked drafts too (require_checked_draft).
 */

import {
  type BusinessInput,
  CHECKER_VERSION,
  type CheckReplyResult,
  checkReply,
  type DraftModel,
  suggestSafeVersion,
} from "@reviewiro/core";
import { approvalLinkUrl, createApprovalToken, verifyApprovalToken } from "@reviewiro/core/server";
import { type EmailSender, renderApprovalEmail } from "@reviewiro/email";
import type { ReplyPublisher } from "@reviewiro/google";
import type { MemberRole } from "@/lib/onboarding/steps";
import type {
  ApprovalRecord,
  DraftRecord,
  DraftSource,
  InboxStore,
  LocationRecord,
  OrgSettings,
  ReviewRecord,
} from "./store";

export interface InboxDeps {
  store: InboxStore;
  publisher: ReplyPublisher;
  /** Needed to send approval emails and to open approval links. */
  approvalSecret?: string;
  sendEmail?: EmailSender;
  appUrl?: string;
  /** Writes safe versions. Without one, a template reply is used. */
  model?: DraftModel;
  now?: () => Date;
}

/** Who is acting in the app. From the session, never from the form. */
export interface Actor {
  userId: string;
  orgId: string;
  role: MemberRole;
}

export const canApprove = (role: MemberRole) => role === "owner" || role === "approver";

/** Statuses an owner can still approve a reply for. */
const OPEN: ReviewRecord["status"][] = ["needs_reply", "awaiting_approval", "held", "had_reply", "skipped"];

// ---------------------------------------------------------------- shared reads

interface ReviewContext {
  org: OrgSettings & { industry: NonNullable<OrgSettings["industry"]> };
  review: ReviewRecord;
  location: LocationRecord | null;
  business: BusinessInput;
}

async function loadReview(store: InboxStore, orgId: string, reviewId: string): Promise<ReviewContext | null> {
  const [org, review] = await Promise.all([store.getOrg(orgId), store.getReview(orgId, reviewId)]);
  if (!org?.industry || !review) return null;
  const location = await store.getLocation(orgId, review.locationId);
  return { org: { ...org, industry: org.industry }, review, location, business: businessFor(org, location) };
}

/** What the checker knows about this business: its own phone numbers. */
export function businessFor(org: OrgSettings, location: LocationRecord | null): BusinessInput {
  const phones = [org.phone, location?.phone].filter((p): p is string => !!p?.trim());
  return {
    name: org.name,
    industry: org.industry ?? "other",
    tone: org.tone,
    signOff: org.signOff,
    // BusinessInput carries one phone for prompts; the checker gets every phone below.
    phone: phones[0] ?? null,
  };
}

export function checkFor(text: string, org: OrgSettings, location: LocationRecord | null): CheckReplyResult {
  const phones = [org.phone, location?.phone].filter((p): p is string => !!p?.trim());
  return checkReply(text, { industry: org.industry ?? "other", business: { phones } });
}

// ---------------------------------------------------------------- approving in the app

export type ApproveResult =
  | { ok: true; outcome: "waiting_for_google" | "posted" | "failed_to_post"; approvalId: string }
  | {
      ok: false;
      reason: "not_allowed" | "not_found" | "already_done" | "blocked";
      check?: CheckReplyResult;
    };

/** "Approve and post" in the app, for a draft that's already saved. */
export async function approveDraft(deps: InboxDeps, actor: Actor, reviewId: string, draftId: string): Promise<ApproveResult> {
  if (!canApprove(actor.role)) return { ok: false, reason: "not_allowed" };
  const ctx = await loadReview(deps.store, actor.orgId, reviewId);
  if (!ctx) return { ok: false, reason: "not_found" };
  const draft = await deps.store.getDraft(actor.orgId, draftId);
  if (!draft || draft.reviewId !== reviewId) return { ok: false, reason: "not_found" };
  return approveChecked(deps, ctx, draft, actor.userId, "app");
}

/**
 * Saves a reply the owner wrote or picked (their edit, or a safe version),
 * checks it, and approves it. A teammate who needs approval sends it to the
 * owner instead.
 */
export async function saveReply(
  deps: InboxDeps,
  actor: Actor,
  input: { reviewId: string; text: string; source: Extract<DraftSource, "human" | "safe_rewrite"> },
): Promise<ApproveResult | { ok: true; outcome: "sent_for_approval"; approvalId: string }> {
  const ctx = await loadReview(deps.store, actor.orgId, input.reviewId);
  if (!ctx) return { ok: false, reason: "not_found" };
  if (!OPEN.includes(ctx.review.status)) return { ok: false, reason: "already_done" };

  const text = input.text.replace(/\r\n/g, "\n").trim();
  const check = checkFor(text, ctx.org, ctx.location);
  const draft = await deps.store.insertDraft({
    orgId: actor.orgId,
    reviewId: input.reviewId,
    body: text,
    source: input.source,
    authorUserId: actor.userId,
    check,
    checkerVersion: CHECKER_VERSION,
  });
  if (!check.ok) return { ok: false, reason: "blocked", check };

  if (!canApprove(actor.role)) {
    const approval = await requestApproval(deps, actor.orgId, input.reviewId, draft.id, actor.userId);
    return { ok: true, outcome: "sent_for_approval", approvalId: approval.id };
  }
  return approveChecked(deps, ctx, draft, actor.userId, "app");
}

async function approveChecked(
  deps: InboxDeps,
  ctx: ReviewContext,
  draft: DraftRecord,
  userId: string,
  via: "app" | "email",
): Promise<ApproveResult> {
  if (!OPEN.includes(ctx.review.status)) return { ok: false, reason: "already_done" };

  // The guarantee: check the exact text again, with today's settings.
  const check = checkFor(draft.body, ctx.org, ctx.location);
  if (!check.ok || !draft.checkPassed) return { ok: false, reason: "blocked", check };

  const approvalId = await deps.store.approveReply({
    orgId: ctx.org.id,
    reviewId: ctx.review.id,
    draftId: draft.id,
    userId,
    via,
  });
  if (!approvalId) return { ok: false, reason: "already_done" };

  const outcome = await publish(deps, ctx, draft, approvalId, userId);
  return { ok: true, outcome, approvalId };
}

/** Hands an approved reply to Google. Until Google is connected, it waits as 'approved'. */
async function publish(
  deps: InboxDeps,
  ctx: ReviewContext,
  draft: DraftRecord,
  approvalId: string,
  userId: string,
): Promise<"waiting_for_google" | "posted" | "failed_to_post"> {
  if (!ctx.location) return "waiting_for_google";
  let result;
  try {
    result = await deps.publisher.publish({
      googleAccountName: ctx.location.googleAccountName,
      googleLocationName: ctx.location.googleLocationName,
      googleReviewId: ctx.review.googleReviewId,
      body: draft.body,
    });
  } catch (error) {
    // Approved is saved; posting is retried later.
    console.error("Posting to Google failed", error);
    return "waiting_for_google";
  }

  if (result.status === "posted") {
    await deps.store.insertPostedReply({
      orgId: ctx.org.id,
      reviewId: ctx.review.id,
      draftId: draft.id,
      approvalId,
      body: draft.body,
      postedBy: userId,
      postedAt: result.postedAt,
    });
    await deps.store.setReviewStatus(ctx.org.id, ctx.review.id, "posted");
    return "posted";
  }
  if (result.status === "failed") {
    await deps.store.setReviewStatus(ctx.org.id, ctx.review.id, "held");
    await deps.store.audit({
      orgId: ctx.org.id,
      userId: null,
      kind: "system",
      action: "reply.post_failed",
      subjectTable: "reviews",
      subjectId: ctx.review.id,
      details: { reason: result.reason },
    });
    return "failed_to_post";
  }
  return "waiting_for_google";
}

// ---------------------------------------------------------------- other inbox actions

export async function skipReview(deps: InboxDeps, actor: Actor, reviewId: string) {
  if (!canApprove(actor.role)) return { ok: false as const, reason: "not_allowed" as const };
  const review = await deps.store.getReview(actor.orgId, reviewId);
  if (!review) return { ok: false as const, reason: "not_found" as const };
  if (!["needs_reply", "awaiting_approval"].includes(review.status)) return { ok: false as const, reason: "already_done" as const };
  await deps.store.setReviewStatus(actor.orgId, reviewId, "skipped");
  await deps.store.audit({ orgId: actor.orgId, userId: actor.userId, kind: "user", action: "review.skipped", subjectTable: "reviews", subjectId: reviewId });
  return { ok: true as const };
}

/** "Keep as is" on an old reply the audit flagged. */
export async function keepExistingReply(deps: InboxDeps, actor: Actor, reviewId: string) {
  if (!canApprove(actor.role)) return { ok: false as const, reason: "not_allowed" as const };
  const review = await deps.store.getReview(actor.orgId, reviewId);
  if (!review || review.status !== "had_reply" || !review.existingReplyRisky) {
    return { ok: false as const, reason: "not_found" as const };
  }
  await deps.store.clearRiskyFlag(actor.orgId, reviewId);
  await deps.store.audit({ orgId: actor.orgId, userId: actor.userId, kind: "user", action: "existing_reply.kept", subjectTable: "reviews", subjectId: reviewId });
  return { ok: true as const };
}

/** A safe version of a reply that can't be posted. Always passes the checker. */
export async function safeVersionFor(deps: InboxDeps, actor: Actor, reviewId: string, text: string) {
  const ctx = await loadReview(deps.store, actor.orgId, reviewId);
  if (!ctx) return null;
  const result = await suggestSafeVersion({
    text,
    review: { reviewerName: ctx.review.reviewerName, starRating: ctx.review.starRating, comment: ctx.review.comment },
    business: ctx.business,
    model: deps.model,
  });
  // Check with every phone the business has, like approval does.
  const check = checkFor(result.text, ctx.org, ctx.location);
  return check.ok ? { text: result.text, check } : null;
}

// ---------------------------------------------------------------- asking for approval by email

/**
 * Puts a checked draft in front of the owner and approvers: a pending
 * approval, and an email with a signed one-tap link for each of them.
 */
export async function requestApproval(
  deps: InboxDeps,
  orgId: string,
  reviewId: string,
  draftId: string,
  requestedBy: string | null,
): Promise<ApprovalRecord> {
  const { store } = deps;
  const now = deps.now?.() ?? new Date();
  const ctx = await loadReview(store, orgId, reviewId);
  const draft = await store.getDraft(orgId, draftId);
  if (!ctx || !draft || draft.reviewId !== reviewId) throw new Error("Review or draft not found.");
  if (!draft.checkPassed || !checkFor(draft.body, ctx.org, ctx.location).ok) {
    throw new Error("Only a reply that passes the checker can be sent for approval.");
  }

  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const approval = await store.createPendingApproval({ orgId, reviewId, draftId, requestedBy, expiresAt });
  await store.setReviewStatus(orgId, reviewId, "awaiting_approval");

  if (!deps.sendEmail || !deps.approvalSecret || !deps.appUrl) return approval;

  const recipients = await store.listApproversToEmail(orgId);
  for (const member of recipients) {
    if (member.userId === requestedBy) continue;
    const token = createApprovalToken({ approvalId: approval.id, memberId: member.id, secret: deps.approvalSecret, now });
    await store.insertApprovalToken({ orgId, approvalId: approval.id, memberId: member.id, tokenHash: token.tokenHash, expiresAt: token.expiresAt });

    const email = renderApprovalEmail({
      recipientFirstName: member.displayName?.split(/\s+/)[0] ?? null,
      businessName: ctx.org.name,
      locationTitle: ctx.location?.title,
      reviewerName: ctx.review.reviewerName,
      starRating: ctx.review.starRating,
      reviewText: ctx.review.comment,
      reply: draft.body,
      approveUrl: approvalLinkUrl(deps.appUrl, token.token),
      editUrl: new URL(`/inbox?r=${reviewId}`, deps.appUrl).toString(),
      settingsUrl: new URL("/onboarding/replies", deps.appUrl).toString(),
    });
    try {
      await deps.sendEmail({ to: member.email, ...email, tag: "approval" });
    } catch (error) {
      // The reply still waits in the inbox; one failed email shouldn't stop the rest.
      console.error(`Approval email to member ${member.id} failed`, error);
    }
  }
  return approval;
}

// ---------------------------------------------------------------- the approve page

export type ApprovalLinkView =
  | {
      state: "ready" | "approved" | "handled";
      businessName: string;
      locationTitle: string | null;
      reviewerName: string | null;
      starRating: number;
      reviewText: string | null;
      reply: string;
      reviewId: string;
    }
  | { state: "expired" | "invalid" };

/**
 * What the approve page shows. Reads only: opening the link never approves,
 * because email scanners open links too.
 *
 *   ready    → the reply and a big Approve button
 *   approved → already approved (maybe by this link a moment ago)
 *   handled  → replaced by a newer reply, skipped, or approved another way
 */
export async function readApprovalLink(deps: InboxDeps, token: string): Promise<ApprovalLinkView> {
  const verified = verifyApprovalToken(token, { secret: secretOf(deps), now: deps.now?.() });
  if (!verified.ok) return { state: verified.reason === "expired" ? "expired" : "invalid" };

  const row = await deps.store.findApprovalToken(verified.tokenHash);
  if (!row || row.approvalId !== verified.approvalId) return { state: "invalid" };
  const approval = await deps.store.getApproval(row.approvalId);
  if (!approval) return { state: "invalid" };
  const [ctx, draft] = await Promise.all([
    loadReview(deps.store, approval.orgId, approval.reviewId),
    deps.store.getDraft(approval.orgId, approval.draftId),
  ]);
  if (!ctx || !draft) return { state: "invalid" };

  const view = {
    businessName: ctx.org.name,
    locationTitle: ctx.location?.title ?? null,
    reviewerName: ctx.review.reviewerName,
    starRating: ctx.review.starRating,
    reviewText: ctx.review.comment,
    reply: draft.body,
    reviewId: ctx.review.id,
  };

  if (approval.status === "approved") return { state: "approved", ...view };
  if (approval.status !== "pending" || !OPEN.includes(ctx.review.status)) return { state: "handled", ...view };
  if (row.usedAt) return { state: "handled", ...view };
  return { state: "ready", ...view };
}

export type LinkApproveResult =
  | { ok: true; outcome: "waiting_for_google" | "posted" | "failed_to_post" }
  | { ok: false; reason: "expired" | "invalid" | "already_done" | "not_allowed" | "blocked" };

/** Tapping Approve on the approve page (a POST). Uses the link up. */
export async function approveFromLink(deps: InboxDeps, token: string): Promise<LinkApproveResult> {
  const verified = verifyApprovalToken(token, { secret: secretOf(deps), now: deps.now?.() });
  if (!verified.ok) return { ok: false, reason: verified.reason === "expired" ? "expired" : "invalid" };

  // Single use: only one tap ever gets the row back.
  const row = await deps.store.consumeApprovalToken(verified.tokenHash);
  if (!row) {
    const known = await deps.store.findApprovalToken(verified.tokenHash);
    return { ok: false, reason: known ? "already_done" : "invalid" };
  }
  if (row.approvalId !== verified.approvalId || row.memberId !== verified.memberId) return { ok: false, reason: "invalid" };

  const approval = await deps.store.getApproval(row.approvalId);
  if (!approval) return { ok: false, reason: "invalid" };
  if (approval.status !== "pending") return { ok: false, reason: "already_done" };

  // The person may have lost the right to approve since the email went out.
  const member = await deps.store.getMember(row.memberId);
  if (!member || member.orgId !== approval.orgId || !canApprove(member.role)) return { ok: false, reason: "not_allowed" };

  const [ctx, draft] = await Promise.all([
    loadReview(deps.store, approval.orgId, approval.reviewId),
    deps.store.getDraft(approval.orgId, approval.draftId),
  ]);
  if (!ctx || !draft) return { ok: false, reason: "invalid" };

  const result = await approveChecked(deps, ctx, draft, member.userId, "email");
  if (result.ok) return { ok: true, outcome: result.outcome };
  if (result.reason === "blocked") return { ok: false, reason: "blocked" };
  return { ok: false, reason: result.reason === "already_done" ? "already_done" : "invalid" };
}

function secretOf(deps: InboxDeps): string {
  if (!deps.approvalSecret) throw new Error("APPROVAL_LINK_SECRET is not set.");
  return deps.approvalSecret;
}
