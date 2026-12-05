import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, Row } from "@reviewiro/db";
import { toByteaHex } from "@reviewiro/core/server";
import type { CheckReplyResult } from "@reviewiro/core";
import type {
  ApprovalRecord,
  ApprovalTokenRecord,
  DraftRecord,
  InboxStore,
  LocationRecord,
  MemberRecord,
  OrgSettings,
  ReviewRecord,
} from "./store";

type Admin = SupabaseClient<Database>;

function must<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Couldn't ${what}: ${result.error.message}`);
  return result.data;
}

/** Like must(), for a query that always returns rows (a list, or .single()). */
function rows<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  const data = must(result, what);
  if (data === null || data === undefined) throw new Error(`Couldn't ${what}: no data`);
  return data;
}

export const toOrg = (o: Row<"organizations">): OrgSettings => ({
  id: o.id,
  name: o.name,
  industry: o.business_type,
  tone: o.tone,
  signOff: o.sign_off,
  phone: o.phone,
});

export const toMember = (m: Row<"members">): MemberRecord => ({
  id: m.id,
  orgId: m.org_id,
  userId: m.user_id,
  role: m.role,
  displayName: m.display_name,
  email: m.email,
  emailAlerts: m.email_alerts,
});

export const toLocation = (l: Row<"locations">): LocationRecord => ({
  id: l.id,
  orgId: l.org_id,
  title: l.title,
  phone: l.phone,
  googleAccountName: l.google_account_name,
  googleLocationName: l.google_location_name,
});

export const toReview = (r: Row<"reviews">): ReviewRecord => ({
  id: r.id,
  orgId: r.org_id,
  locationId: r.location_id,
  googleReviewId: r.google_review_id,
  reviewerName: r.reviewer_name,
  starRating: r.star_rating,
  comment: r.comment,
  reviewCreatedAt: r.review_created_at,
  status: r.status,
  existingReply: r.existing_reply,
  existingReplyRisky: r.existing_reply_risky,
});

export const toDraft = (d: Row<"drafts">): DraftRecord => ({
  id: d.id,
  orgId: d.org_id,
  reviewId: d.review_id,
  body: d.body,
  source: d.source,
  authorUserId: d.author_user_id,
  checkPassed: d.check_passed,
  checkResult: d.check_result as unknown as CheckReplyResult,
  createdAt: d.created_at,
});

export const toApproval = (a: Row<"approvals">): ApprovalRecord => ({
  id: a.id,
  orgId: a.org_id,
  reviewId: a.review_id,
  draftId: a.draft_id,
  status: a.status,
  decidedBy: a.decided_by,
  decidedVia: a.decided_via,
  decidedAt: a.decided_at,
  expiresAt: a.expires_at,
});

const toToken = (t: Row<"approval_tokens">): ApprovalTokenRecord => ({
  id: t.id,
  orgId: t.org_id,
  approvalId: t.approval_id,
  memberId: t.member_id,
  expiresAt: t.expires_at,
  usedAt: t.used_at,
});

/** The real store. Uses the secret key, so service.ts checks the user before every call. */
export function supabaseInboxStore(admin: Admin): InboxStore {
  return {
    async getOrg(id) {
      const data = must(await admin.from("organizations").select("*").eq("id", id).maybeSingle(), "read the organization");
      return data ? toOrg(data) : null;
    },
    async getMemberByUser(orgId, userId) {
      const data = must(
        await admin.from("members").select("*").eq("org_id", orgId).eq("user_id", userId).maybeSingle(),
        "read the member",
      );
      return data ? toMember(data) : null;
    },
    async getMember(id) {
      const data = must(await admin.from("members").select("*").eq("id", id).maybeSingle(), "read the member");
      return data ? toMember(data) : null;
    },
    async listApproversToEmail(orgId) {
      const data = rows(
        await admin.from("members").select("*").eq("org_id", orgId).eq("email_alerts", true).in("role", ["owner", "approver"]),
        "list approvers",
      );
      return data.map(toMember);
    },
    async getLocation(orgId, id) {
      const data = must(
        await admin.from("locations").select("*").eq("org_id", orgId).eq("id", id).maybeSingle(),
        "read the location",
      );
      return data ? toLocation(data) : null;
    },
    async getReview(orgId, id) {
      const data = must(await admin.from("reviews").select("*").eq("org_id", orgId).eq("id", id).maybeSingle(), "read the review");
      return data ? toReview(data) : null;
    },
    async setReviewStatus(orgId, id, status) {
      must(await admin.from("reviews").update({ status }).eq("org_id", orgId).eq("id", id), "update the review");
    },
    async clearRiskyFlag(orgId, id) {
      must(
        await admin.from("reviews").update({ existing_reply_risky: false }).eq("org_id", orgId).eq("id", id),
        "update the review",
      );
    },
    async getDraft(orgId, id) {
      const data = must(await admin.from("drafts").select("*").eq("org_id", orgId).eq("id", id).maybeSingle(), "read the draft");
      return data ? toDraft(data) : null;
    },
    async insertDraft(input) {
      const data = rows(
        await admin
          .from("drafts")
          .insert({
            org_id: input.orgId,
            review_id: input.reviewId,
            body: input.body,
            source: input.source,
            author_user_id: input.authorUserId,
            check_passed: input.check.ok,
            check_result: input.check as unknown as Json,
            checker_version: input.checkerVersion,
          })
          .select("*")
          .single(),
        "save the reply",
      );
      return toDraft(data);
    },
    async getApproval(id) {
      const data = must(await admin.from("approvals").select("*").eq("id", id).maybeSingle(), "read the approval");
      return data ? toApproval(data) : null;
    },
    async createPendingApproval(input) {
      must(
        await admin
          .from("approvals")
          .update({ status: "expired", note: "Replaced by a newer reply" })
          .eq("review_id", input.reviewId)
          .eq("status", "pending"),
        "replace the waiting approval",
      );
      const data = rows(
        await admin
          .from("approvals")
          .insert({
            org_id: input.orgId,
            review_id: input.reviewId,
            draft_id: input.draftId,
            requested_by: input.requestedBy,
            expires_at: input.expiresAt.toISOString(),
          })
          .select("*")
          .single(),
        "create the approval",
      );
      return toApproval(data);
    },
    async approveReply(input) {
      return must(
        await admin.rpc("approve_reply", {
          p_org_id: input.orgId,
          p_review_id: input.reviewId,
          p_draft_id: input.draftId,
          p_user_id: input.userId,
          p_via: input.via,
        }),
        "approve the reply",
      );
    },
    async insertApprovalToken(input) {
      must(
        await admin.from("approval_tokens").insert({
          org_id: input.orgId,
          approval_id: input.approvalId,
          member_id: input.memberId,
          token_hash: toByteaHex(input.tokenHash),
          expires_at: input.expiresAt.toISOString(),
        }),
        "save the approval link",
      );
    },
    async findApprovalToken(hash) {
      const data = must(
        await admin.from("approval_tokens").select("*").eq("token_hash", toByteaHex(hash)).maybeSingle(),
        "read the approval link",
      );
      return data ? toToken(data) : null;
    },
    async consumeApprovalToken(hash) {
      const data = must(
        await admin.rpc("consume_approval_token", { p_token_hash: toByteaHex(hash) }),
        "use the approval link",
      );
      const row = Array.isArray(data) ? data[0] : data;
      return row ? toToken(row) : null;
    },
    async insertPostedReply(input) {
      must(
        await admin.from("posted_replies").insert({
          org_id: input.orgId,
          review_id: input.reviewId,
          draft_id: input.draftId,
          approval_id: input.approvalId,
          body: input.body,
          posted_by: input.postedBy,
          posted_at: input.postedAt.toISOString(),
        }),
        "record the posted reply",
      );
    },
    async audit(entry) {
      must(
        await admin.from("audit_log").insert({
          org_id: entry.orgId,
          actor_user_id: entry.userId,
          actor_kind: entry.kind,
          action: entry.action,
          subject_table: entry.subjectTable ?? null,
          subject_id: entry.subjectId ?? null,
          details: (entry.details ?? {}) as Json,
        }),
        "write the audit log",
      );
    },
  };
}
