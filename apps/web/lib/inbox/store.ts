/**
 * What the inbox and approval logic need from the database. service.ts
 * works only through this, so its rules are tested with an in-memory store
 * (memory-store.ts) and run for real with Supabase (supabase-store.ts).
 */

import type { CheckReplyResult, Industry, ReplyTone } from "@reviewiro/core";
import type { MemberRole } from "@/lib/onboarding/steps";

export type ReviewStatus =
  | "needs_reply"
  | "awaiting_approval"
  | "approved"
  | "posted"
  | "live"
  | "held"
  | "skipped"
  | "had_reply";

export type DraftSource = "ai" | "human" | "safe_rewrite";
export type ApprovalStatus = "pending" | "approved" | "sent_back" | "expired";
export type DecisionChannel = "app" | "email";

export interface OrgSettings {
  id: string;
  name: string;
  industry: Industry | null;
  tone: ReplyTone;
  signOff: string | null;
  phone: string | null;
}

export interface MemberRecord {
  id: string;
  orgId: string;
  userId: string;
  role: MemberRole;
  displayName: string | null;
  email: string;
  emailAlerts: boolean;
}

export interface LocationRecord {
  id: string;
  orgId: string;
  title: string;
  phone: string | null;
  googleAccountName: string;
  googleLocationName: string;
}

export interface ReviewRecord {
  id: string;
  orgId: string;
  locationId: string;
  googleReviewId: string;
  reviewerName: string | null;
  starRating: number;
  comment: string | null;
  reviewCreatedAt: string;
  status: ReviewStatus;
  existingReply: string | null;
  existingReplyRisky: boolean;
}

export interface DraftRecord {
  id: string;
  orgId: string;
  reviewId: string;
  body: string;
  source: DraftSource;
  authorUserId: string | null;
  checkPassed: boolean;
  checkResult: CheckReplyResult;
  createdAt: string;
}

export interface ApprovalRecord {
  id: string;
  orgId: string;
  reviewId: string;
  draftId: string;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedVia: DecisionChannel | null;
  decidedAt: string | null;
  expiresAt: string;
}

export interface ApprovalTokenRecord {
  id: string;
  orgId: string;
  approvalId: string;
  memberId: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface NewDraft {
  orgId: string;
  reviewId: string;
  body: string;
  source: DraftSource;
  authorUserId: string | null;
  check: CheckReplyResult;
  checkerVersion: string;
}

export interface InboxStore {
  getOrg(orgId: string): Promise<OrgSettings | null>;
  getMemberByUser(orgId: string, userId: string): Promise<MemberRecord | null>;
  getMember(memberId: string): Promise<MemberRecord | null>;
  /** Owners and approvers who get email alerts. */
  listApproversToEmail(orgId: string): Promise<MemberRecord[]>;

  getLocation(orgId: string, locationId: string): Promise<LocationRecord | null>;
  getReview(orgId: string, reviewId: string): Promise<ReviewRecord | null>;
  setReviewStatus(orgId: string, reviewId: string, status: ReviewStatus): Promise<void>;
  /** "Keep as is" on a risky old reply. */
  clearRiskyFlag(orgId: string, reviewId: string): Promise<void>;

  getDraft(orgId: string, draftId: string): Promise<DraftRecord | null>;
  insertDraft(draft: NewDraft): Promise<DraftRecord>;

  getApproval(approvalId: string): Promise<ApprovalRecord | null>;
  /** Expires any approval still waiting for this review, then adds a pending one. */
  createPendingApproval(input: {
    orgId: string;
    reviewId: string;
    draftId: string;
    requestedBy: string | null;
    expiresAt: Date;
  }): Promise<ApprovalRecord>;
  /** approve_reply(): returns the approval id, or null if the review was already approved. */
  approveReply(input: {
    orgId: string;
    reviewId: string;
    draftId: string;
    userId: string;
    via: DecisionChannel;
  }): Promise<string | null>;

  insertApprovalToken(input: {
    orgId: string;
    approvalId: string;
    memberId: string;
    tokenHash: Buffer;
    expiresAt: Date;
  }): Promise<void>;
  findApprovalToken(tokenHash: Buffer): Promise<ApprovalTokenRecord | null>;
  /** consume_approval_token(): marks it used. Null if unknown, used or expired. */
  consumeApprovalToken(tokenHash: Buffer): Promise<ApprovalTokenRecord | null>;

  insertPostedReply(input: {
    orgId: string;
    reviewId: string;
    draftId: string;
    approvalId: string;
    body: string;
    postedBy: string | null;
    postedAt: Date;
  }): Promise<void>;

  audit(entry: {
    orgId: string;
    userId: string | null;
    kind: "user" | "system" | "email_link";
    action: string;
    subjectTable?: string;
    subjectId?: string;
    details?: Record<string, unknown>;
  }): Promise<void>;
}
