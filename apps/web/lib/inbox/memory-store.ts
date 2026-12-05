/**
 * An in-memory InboxStore for tests. It copies the database's own rules
 * that the service relies on: approve_reply(), consume_approval_token() and
 * the checker backstop on approvals.
 */

import { randomUUID } from "node:crypto";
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

export interface MemoryData {
  orgs: OrgSettings[];
  members: MemberRecord[];
  locations: LocationRecord[];
  reviews: ReviewRecord[];
  drafts: DraftRecord[];
  approvals: ApprovalRecord[];
  tokens: (ApprovalTokenRecord & { tokenHash: string })[];
  posted: { reviewId: string; draftId: string; body: string }[];
  audit: { action: string; kind: string; userId: string | null }[];
}

export function memoryInboxStore(seed: Partial<MemoryData> = {}, now: () => Date = () => new Date()) {
  const data: MemoryData = {
    orgs: [],
    members: [],
    locations: [],
    reviews: [],
    drafts: [],
    approvals: [],
    tokens: [],
    posted: [],
    audit: [],
    ...seed,
  };
  const hex = (b: Buffer) => b.toString("hex");

  const store: InboxStore = {
    async getOrg(id) {
      return data.orgs.find((o) => o.id === id) ?? null;
    },
    async getMemberByUser(orgId, userId) {
      return data.members.find((m) => m.orgId === orgId && m.userId === userId) ?? null;
    },
    async getMember(id) {
      return data.members.find((m) => m.id === id) ?? null;
    },
    async listApproversToEmail(orgId) {
      return data.members.filter((m) => m.orgId === orgId && m.emailAlerts && m.role !== "suggester");
    },
    async getLocation(orgId, id) {
      return data.locations.find((l) => l.orgId === orgId && l.id === id) ?? null;
    },
    async getReview(orgId, id) {
      return data.reviews.find((r) => r.orgId === orgId && r.id === id) ?? null;
    },
    async setReviewStatus(orgId, id, status) {
      const review = data.reviews.find((r) => r.orgId === orgId && r.id === id);
      if (review) review.status = status;
    },
    async clearRiskyFlag(orgId, id) {
      const review = data.reviews.find((r) => r.orgId === orgId && r.id === id);
      if (review) review.existingReplyRisky = false;
    },
    async getDraft(orgId, id) {
      return data.drafts.find((d) => d.orgId === orgId && d.id === id) ?? null;
    },
    async insertDraft(input) {
      const draft: DraftRecord = {
        id: randomUUID(),
        orgId: input.orgId,
        reviewId: input.reviewId,
        body: input.body,
        source: input.source,
        authorUserId: input.authorUserId,
        checkPassed: input.check.ok,
        checkResult: input.check,
        createdAt: now().toISOString(),
      };
      data.drafts.push(draft);
      return draft;
    },
    async getApproval(id) {
      return data.approvals.find((a) => a.id === id) ?? null;
    },
    async createPendingApproval(input) {
      const draft = data.drafts.find((d) => d.id === input.draftId);
      if (!draft?.checkPassed) throw new Error("check_violation");
      for (const a of data.approvals) if (a.reviewId === input.reviewId && a.status === "pending") a.status = "expired";
      const approval: ApprovalRecord = {
        id: randomUUID(),
        orgId: input.orgId,
        reviewId: input.reviewId,
        draftId: input.draftId,
        status: "pending",
        decidedBy: null,
        decidedVia: null,
        decidedAt: null,
        expiresAt: input.expiresAt.toISOString(),
      };
      data.approvals.push(approval);
      return approval;
    },
    async approveReply({ orgId, reviewId, draftId, userId, via }) {
      const review = data.reviews.find((r) => r.orgId === orgId && r.id === reviewId);
      if (!review) throw new Error("no_data_found");
      if (["approved", "posted", "live"].includes(review.status)) return null;
      const draft = data.drafts.find((d) => d.id === draftId && d.reviewId === reviewId);
      if (!draft) throw new Error("foreign_key_violation");
      if (!draft.checkPassed) throw new Error("check_violation");

      for (const a of data.approvals) {
        if (a.reviewId === reviewId && a.status === "pending" && a.draftId !== draftId) a.status = "expired";
      }
      const decided = { status: "approved" as const, decidedBy: userId, decidedVia: via, decidedAt: now().toISOString() };
      let approval = data.approvals.find((a) => a.reviewId === reviewId && a.draftId === draftId && a.status === "pending");
      if (approval) Object.assign(approval, decided);
      else {
        approval = { id: randomUUID(), orgId, reviewId, draftId, expiresAt: now().toISOString(), ...decided };
        data.approvals.push(approval);
      }
      const ids = new Set(data.approvals.filter((a) => a.reviewId === reviewId).map((a) => a.id));
      for (const t of data.tokens) if (!t.usedAt && ids.has(t.approvalId)) t.usedAt = now().toISOString();
      review.status = "approved";
      data.audit.push({ action: "approval.approved", kind: via === "email" ? "email_link" : "user", userId });
      return approval.id;
    },
    async insertApprovalToken(input) {
      data.tokens.push({
        id: randomUUID(),
        orgId: input.orgId,
        approvalId: input.approvalId,
        memberId: input.memberId,
        expiresAt: input.expiresAt.toISOString(),
        usedAt: null,
        tokenHash: hex(input.tokenHash),
      });
    },
    async findApprovalToken(hash) {
      return data.tokens.find((t) => t.tokenHash === hex(hash)) ?? null;
    },
    async consumeApprovalToken(hash) {
      const token = data.tokens.find((t) => t.tokenHash === hex(hash));
      if (!token || token.usedAt || new Date(token.expiresAt) <= now()) return null;
      token.usedAt = now().toISOString();
      return { ...token };
    },
    async insertPostedReply(input) {
      data.posted.push({ reviewId: input.reviewId, draftId: input.draftId, body: input.body });
    },
    async audit(entry) {
      data.audit.push({ action: entry.action, kind: entry.kind, userId: entry.userId });
    },
  };

  return { store, data };
}
