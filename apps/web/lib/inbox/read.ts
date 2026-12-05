import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReplyIssue } from "@reviewiro/core";
import type { Database, InboxTab } from "@reviewiro/db";
import { checkFor } from "./service";
import { toApproval, toDraft, toLocation, toMember, toOrg, toReview } from "./supabase-store";
import type { DraftRecord, LocationRecord, MemberRecord, OrgSettings, ReviewRecord } from "./store";

/**
 * What the inbox shows. Read as the signed-in user, so row-level security
 * keeps it to their own organization.
 */

export interface InboxDraft {
  id: string;
  body: string;
  ok: boolean;
  issues: ReplyIssue[];
}

export interface InboxItem {
  id: string;
  tab: InboxTab;
  status: ReviewRecord["status"];
  reviewerName: string | null;
  starRating: number;
  comment: string | null;
  createdAt: string;
  locationTitle: string | null;
  /** Needs reply: the latest draft. */
  draft: InboxDraft | null;
  /** Replied: what we replied and where it stands. */
  replied: {
    body: string;
    state: "waiting" | "checking" | "live" | "before";
    approvedBy: string | null;
    at: string | null;
  } | null;
  /** Needs a fix: what's on Google or was sent, why it's a problem, and a safe suggestion. */
  fix: {
    kind: "held" | "risky";
    sent: string;
    sentAt: string | null;
    reason: string;
    issues: ReplyIssue[];
    suggestion: InboxDraft | null;
  } | null;
}

export interface InboxData {
  org: OrgSettings;
  locations: LocationRecord[];
  counts: Record<InboxTab, number>;
  items: InboxItem[];
}

type Client = SupabaseClient<Database>;

function must<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error || result.data === null) throw new Error(`Couldn't read ${what}: ${result.error?.message ?? "no data"}`);
  return result.data;
}

export async function loadInbox(supabase: Client, orgId: string): Promise<InboxData> {
  const [orgRow, locationRows, reviewRows, draftRows, approvalRows, postedRows, memberRows] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", orgId).single().then((r) => must(r, "the organization")),
    supabase.from("locations").select("*").eq("org_id", orgId).then((r) => must(r, "locations")),
    supabase
      .from("reviews")
      .select("*")
      .eq("org_id", orgId)
      .not("inbox_tab", "is", null)
      .order("review_created_at", { ascending: false })
      .limit(500)
      .then((r) => must(r, "reviews")),
    supabase.from("drafts").select("*").eq("org_id", orgId).order("created_at", { ascending: false }).then((r) => must(r, "drafts")),
    supabase.from("approvals").select("*").eq("org_id", orgId).order("created_at", { ascending: false }).then((r) => must(r, "approvals")),
    supabase
      .from("posted_replies")
      .select("*")
      .eq("org_id", orgId)
      .order("posted_at", { ascending: false })
      .then((r) => must(r, "posted replies")),
    supabase.from("members").select("*").eq("org_id", orgId).then((r) => must(r, "members")),
  ]);

  const org = toOrg(orgRow);
  const locations = locationRows.map(toLocation);
  const members = memberRows.map(toMember);
  const drafts = draftRows.map(toDraft);
  const approvals = approvalRows.map(toApproval);

  const items = reviewRows
    .filter((r) => r.inbox_tab)
    .map((row) => {
      const review = toReview(row);
      const location = locations.find((l) => l.id === review.locationId) ?? null;
      const forReview = drafts.filter((d) => d.reviewId === review.id); // newest first
      const posted = postedRows.filter((p) => p.review_id === review.id);
      return toItem(row.inbox_tab as InboxTab, review, org, location, forReview, approvals, posted, members);
    });

  const counts: Record<InboxTab, number> = { needs_reply: 0, needs_fix: 0, replied: 0 };
  for (const item of items) counts[item.tab] += 1;
  return { org, locations, counts, items };
}

function draftView(draft: DraftRecord | undefined, org: OrgSettings, location: LocationRecord | null): InboxDraft | null {
  if (!draft) return null;
  // Checked again with today's settings, so what the owner sees is what approval will find.
  const check = checkFor(draft.body, org, location);
  return { id: draft.id, body: draft.body, ok: check.ok && draft.checkPassed, issues: check.issues };
}

function nameOf(members: MemberRecord[], userId: string | null): string | null {
  if (!userId) return null;
  const m = members.find((x) => x.userId === userId);
  return m ? (m.displayName ?? m.email) : null;
}

function toItem(
  tab: InboxTab,
  review: ReviewRecord,
  org: OrgSettings,
  location: LocationRecord | null,
  drafts: DraftRecord[],
  approvals: ReturnType<typeof toApproval>[],
  posted: Database["public"]["Tables"]["posted_replies"]["Row"][],
  members: MemberRecord[],
): InboxItem {
  const item: InboxItem = {
    id: review.id,
    tab,
    status: review.status,
    reviewerName: review.reviewerName,
    starRating: review.starRating,
    comment: review.comment,
    createdAt: review.reviewCreatedAt,
    locationTitle: location?.title ?? null,
    draft: null,
    replied: null,
    fix: null,
  };

  if (tab === "needs_reply") {
    item.draft = draftView(drafts[0], org, location);
  }

  if (tab === "replied") {
    const approval = approvals.find((a) => a.reviewId === review.id && a.status === "approved");
    const draft = approval ? drafts.find((d) => d.id === approval.draftId) : undefined;
    if (review.status === "had_reply" || !draft) {
      item.replied = { body: review.existingReply ?? "", state: "before", approvedBy: null, at: null };
    } else {
      const state = review.status === "live" ? "live" : review.status === "posted" ? "checking" : "waiting";
      item.replied = {
        body: draft.body,
        state,
        approvedBy: nameOf(members, approval!.decidedBy),
        at: posted[0]?.posted_at ?? approval!.decidedAt,
      };
    }
  }

  if (tab === "needs_fix") {
    const suggestion = draftView(
      drafts.find((d) => d.source === "safe_rewrite" || d.source === "human"),
      org,
      location,
    );
    if (review.status === "held") {
      const held = posted.find((p) => p.state === "held") ?? posted[0];
      const violation = (held?.policy_violation ?? null) as { reason?: string } | null;
      const sent = held?.body ?? "";
      item.fix = {
        kind: "held",
        sent,
        sentAt: held?.posted_at ?? null,
        reason: violation?.reason ?? "Google didn't publish this reply.",
        issues: checkFor(sent, org, location).issues,
        suggestion: suggestion?.ok ? suggestion : null,
      };
    } else {
      const sent = review.existingReply ?? "";
      const check = checkFor(sent, org, location);
      const blocking = check.issues.filter((i) => i.severity === "block");
      item.fix = {
        kind: "risky",
        sent,
        sentAt: null,
        reason: blocking.map((i) => i.message).filter((m, i, all) => all.indexOf(m) === i).join(" "),
        issues: check.issues,
        suggestion: suggestion?.ok ? suggestion : null,
      };
    }
  }

  return item;
}
