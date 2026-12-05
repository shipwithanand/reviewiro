import { checkReply } from "@reviewiro/core";
import type { EmailMessage } from "@reviewiro/email";
import type { ReplyPublisher } from "@reviewiro/google";
import { notConnectedPublisher } from "@reviewiro/google";
import { describe, expect, it } from "vitest";
import { memoryInboxStore } from "./memory-store";
import {
  type Actor,
  approveDraft,
  approveFromLink,
  type InboxDeps,
  keepExistingReply,
  readApprovalLink,
  requestApproval,
  safeVersionFor,
  saveReply,
  skipReview,
} from "./service";
import type { DraftRecord, MemberRecord, ReviewRecord } from "./store";

const SECRET = "test-secret-that-is-at-least-32-characters-long";
const ORG = "org-1";
const OWNER: Actor = { userId: "user-owner", orgId: ORG, role: "owner" };
const SUGGESTER: Actor = { userId: "user-sugg", orgId: ORG, role: "suggester" };

const member = (patch: Partial<MemberRecord>): MemberRecord => ({
  id: "m-x",
  orgId: ORG,
  userId: "u-x",
  role: "owner",
  displayName: null,
  email: "x@example.test",
  emailAlerts: true,
  ...patch,
});

const review = (patch: Partial<ReviewRecord> = {}): ReviewRecord => ({
  id: "rev-1",
  orgId: ORG,
  locationId: "loc-1",
  googleReviewId: "g-1",
  reviewerName: "Sarah M.",
  starRating: 5,
  comment: "Dr. Patel was so gentle with my crown replacement.",
  reviewCreatedAt: "2026-12-01T10:00:00Z",
  status: "needs_reply",
  existingReply: null,
  existingReplyRisky: false,
  ...patch,
});

const draft = (body: string, patch: Partial<DraftRecord> = {}): DraftRecord => {
  const check = checkReply(body, { industry: "dental", business: { phones: ["(555) 014-2290"] } });
  return {
    id: "draft-1",
    orgId: ORG,
    reviewId: "rev-1",
    body,
    source: "ai",
    authorUserId: null,
    checkPassed: check.ok,
    checkResult: check,
    createdAt: "2026-12-01T10:01:00Z",
    ...patch,
  };
};

const SAFE = "Thank you so much for taking the time to share this! It means a lot to our whole team.";
const UNSAFE = "Thanks Sarah! So glad your crown went well. See you at your 6-month check-up!";

function setup(options: { publisher?: ReplyPublisher; now?: Date } = {}) {
  let clock = options.now ?? new Date("2026-12-05T12:00:00Z");
  const now = () => clock;
  const { store, data } = memoryInboxStore(
    {
      orgs: [{ id: ORG, name: "Maple Grove Dental", industry: "dental", tone: "warm", signOff: null, phone: "(555) 014-2290" }],
      members: [
        member({ id: "m-owner", userId: OWNER.userId, role: "owner", displayName: "Priya Shah", email: "priya@example.test" }),
        member({ id: "m-approver", userId: "user-appr", role: "approver", email: "alex@example.test" }),
        member({ id: "m-quiet", userId: "user-quiet", role: "approver", email: "quiet@example.test", emailAlerts: false }),
        member({ id: "m-sugg", userId: SUGGESTER.userId, role: "suggester", email: "sam@example.test" }),
      ],
      locations: [
        { id: "loc-1", orgId: ORG, title: "Oak St", phone: null, googleAccountName: "accounts/1", googleLocationName: "locations/1" },
      ],
      reviews: [review()],
      drafts: [draft(SAFE)],
    },
    now,
  );
  const emails: EmailMessage[] = [];
  const deps: InboxDeps = {
    store,
    publisher: options.publisher ?? notConnectedPublisher,
    approvalSecret: SECRET,
    appUrl: "https://app.test",
    sendEmail: async (message) => {
      emails.push(message);
      return { id: String(emails.length) };
    },
    now,
  };
  const linkFor = (email: EmailMessage) => email.text.match(/approve\/(\S+)/)![1]!;
  return { deps, data, emails, linkFor, tick: (ms: number) => (clock = new Date(clock.getTime() + ms)) };
}

describe("approving in the app", () => {
  it("approves a checked draft and waits for Google", async () => {
    const { deps, data } = setup();
    const result = await approveDraft(deps, OWNER, "rev-1", "draft-1");
    expect(result).toMatchObject({ ok: true, outcome: "waiting_for_google" });
    expect(data.reviews[0]!.status).toBe("approved");
    expect(data.approvals[0]).toMatchObject({ status: "approved", decidedVia: "app", decidedBy: OWNER.userId });
  });

  it("doesn't let a teammate who needs approval approve", async () => {
    const { deps, data } = setup();
    expect(await approveDraft(deps, SUGGESTER, "rev-1", "draft-1")).toEqual({ ok: false, reason: "not_allowed" });
    expect(data.reviews[0]!.status).toBe("needs_reply");
  });

  it("checks the text again right before approving", async () => {
    const { deps, data } = setup();
    // Saved as passing, but the text has a phone number that isn't the business's.
    data.drafts.push({ ...draft("Call me at (555) 999-1234."), id: "draft-2", checkPassed: true });
    const result = await approveDraft(deps, OWNER, "rev-1", "draft-2");
    expect(result).toMatchObject({ ok: false, reason: "blocked" });
    expect(data.approvals).toHaveLength(0);
  });

  it("approves only once", async () => {
    const { deps, data } = setup();
    await approveDraft(deps, OWNER, "rev-1", "draft-1");
    expect(await approveDraft(deps, OWNER, "rev-1", "draft-1")).toEqual({ ok: false, reason: "already_done" });
    expect(data.approvals).toHaveLength(1);
  });

  it("won't approve a draft from another review", async () => {
    const { deps, data } = setup();
    data.reviews.push(review({ id: "rev-2", googleReviewId: "g-2" }));
    expect(await approveDraft(deps, OWNER, "rev-2", "draft-1")).toEqual({ ok: false, reason: "not_found" });
  });

  it("records the post when Google accepts it", async () => {
    const publisher: ReplyPublisher = { publish: async () => ({ status: "posted", postedAt: new Date() }) };
    const { deps, data } = setup({ publisher });
    expect(await approveDraft(deps, OWNER, "rev-1", "draft-1")).toMatchObject({ ok: true, outcome: "posted" });
    expect(data.reviews[0]!.status).toBe("posted");
    expect(data.posted).toEqual([{ reviewId: "rev-1", draftId: "draft-1", body: SAFE }]);
  });

  it("moves the review to Needs a fix when Google refuses it", async () => {
    const publisher: ReplyPublisher = { publish: async () => ({ status: "failed", reason: "policy" }) };
    const { deps, data } = setup({ publisher });
    expect(await approveDraft(deps, OWNER, "rev-1", "draft-1")).toMatchObject({ ok: true, outcome: "failed_to_post" });
    expect(data.reviews[0]!.status).toBe("held");
  });
});

describe("editing a reply", () => {
  it("saves an edit with blocked words but doesn't approve it", async () => {
    const { deps, data } = setup();
    const result = await saveReply(deps, OWNER, { reviewId: "rev-1", text: UNSAFE, source: "human" });
    expect(result).toMatchObject({ ok: false, reason: "blocked" });
    expect(data.drafts.at(-1)).toMatchObject({ body: UNSAFE, checkPassed: false, source: "human" });
    expect(data.reviews[0]!.status).toBe("needs_reply");
  });

  it("approves a safe edit, replacing the draft that was waiting", async () => {
    const { deps, data } = setup();
    await requestApproval(deps, ORG, "rev-1", "draft-1", null);
    const result = await saveReply(deps, OWNER, { reviewId: "rev-1", text: `  ${SAFE} Truly.  `, source: "safe_rewrite" });
    expect(result).toMatchObject({ ok: true, outcome: "waiting_for_google" });
    expect(data.drafts.at(-1)).toMatchObject({ body: `${SAFE} Truly.`, source: "safe_rewrite", authorUserId: OWNER.userId });
    expect(data.approvals.map((a) => a.status)).toEqual(["expired", "approved"]);
  });

  it("sends a teammate's reply to the owner and approvers instead of posting", async () => {
    const { deps, data, emails } = setup();
    const result = await saveReply(deps, SUGGESTER, { reviewId: "rev-1", text: SAFE, source: "human" });
    expect(result).toMatchObject({ ok: true, outcome: "sent_for_approval" });
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
    expect(emails.map((e) => e.to).sort()).toEqual(["alex@example.test", "priya@example.test"]);
  });

  it("offers a safe version that passes the checker", async () => {
    const { deps } = setup();
    const safe = await safeVersionFor(deps, OWNER, "rev-1", UNSAFE);
    expect(safe?.check.ok).toBe(true);
    expect(safe?.text).not.toMatch(/crown|Sarah/);
  });
});

describe("approval emails", () => {
  it("emails owners and approvers who want alerts, with a link each", async () => {
    const { deps, data, emails } = setup();
    await requestApproval(deps, ORG, "rev-1", "draft-1", null);
    expect(emails.map((e) => e.to).sort()).toEqual(["alex@example.test", "priya@example.test"]);
    expect(emails[0]!.subject).toBe("New 5★ review at Oak St. Reply ready");
    expect(emails[0]!.html).toContain("https://app.test/approve/");
    expect(data.tokens).toHaveLength(2);
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
  });

  it("stores only a hash of each link", async () => {
    const { deps, data, emails, linkFor } = setup();
    await requestApproval(deps, ORG, "rev-1", "draft-1", null);
    const token = linkFor(emails[0]!);
    expect(JSON.stringify(data.tokens)).not.toContain(token);
  });

  it("refuses to ask for approval of a reply that fails the checker", async () => {
    const { deps, data } = setup();
    data.drafts.push(draft(UNSAFE, { id: "draft-bad" }));
    await expect(requestApproval(deps, ORG, "rev-1", "draft-bad", null)).rejects.toThrow(/checker/);
  });
});

describe("the approve link", () => {
  async function sent() {
    const ctx = setup();
    await requestApproval(ctx.deps, ORG, "rev-1", "draft-1", null);
    const ownerEmail = ctx.emails.find((e) => e.to === "priya@example.test")!;
    return { ...ctx, token: ctx.linkFor(ownerEmail) };
  }

  it("opening it only shows the reply; it never approves", async () => {
    const { deps, data, token } = await sent();
    const view = await readApprovalLink(deps, token);
    await readApprovalLink(deps, token); // an email scanner opening it again
    expect(view).toMatchObject({ state: "ready", reply: SAFE, businessName: "Maple Grove Dental" });
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
    expect(data.tokens.every((t) => t.usedAt === null)).toBe(true);
  });

  it("tapping Approve approves it, as the person it was sent to", async () => {
    const { deps, data, token } = await sent();
    expect(await approveFromLink(deps, token)).toEqual({ ok: true, outcome: "waiting_for_google" });
    expect(data.approvals[0]).toMatchObject({ status: "approved", decidedVia: "email", decidedBy: OWNER.userId });
    expect(data.audit.find((a) => a.action === "approval.approved")?.kind).toBe("email_link");
    expect((await readApprovalLink(deps, token)).state).toBe("approved");
  });

  it("works once", async () => {
    const { deps, data, token } = await sent();
    await approveFromLink(deps, token);
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "already_done" });
    expect(data.approvals.filter((a) => a.status === "approved")).toHaveLength(1);
  });

  it("stops working once someone approves another way", async () => {
    const { deps, emails, linkFor, token } = await sent();
    const approverToken = linkFor(emails.find((e) => e.to === "alex@example.test")!);
    await approveFromLink(deps, approverToken);
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "already_done" });
  });

  it("stops working when the owner posts their own edit instead", async () => {
    const { deps, token } = await sent();
    await saveReply(deps, OWNER, { reviewId: "rev-1", text: `${SAFE} Thanks again.`, source: "human" });
    expect((await readApprovalLink(deps, token)).state).toBe("handled");
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "already_done" });
  });

  it("expires after 24 hours", async () => {
    const { deps, data, token, tick } = await sent();
    tick(24 * 60 * 60 * 1000 + 1000);
    expect(await readApprovalLink(deps, token)).toEqual({ state: "expired" });
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "expired" });
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
  });

  it("refuses a changed or made-up link", async () => {
    const { deps, token } = await sent();
    const changed = `${token.slice(0, -2)}${token.endsWith("A") ? "B" : "A"}A`;
    expect(await readApprovalLink(deps, changed)).toEqual({ state: "invalid" });
    expect(await approveFromLink(deps, changed)).toEqual({ ok: false, reason: "invalid" });
    expect(await approveFromLink(deps, "nonsense")).toEqual({ ok: false, reason: "invalid" });
  });

  it("refuses someone who can no longer approve", async () => {
    const { deps, data, token } = await sent();
    data.members.find((m) => m.id === "m-owner")!.role = "suggester";
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "not_allowed" });
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
  });

  it("re-checks the reply before approving", async () => {
    const { deps, data, token } = await sent();
    data.orgs[0]!.industry = "dental";
    data.drafts[0]!.body = UNSAFE; // as if the rules got stricter since it was checked
    expect(await approveFromLink(deps, token)).toEqual({ ok: false, reason: "blocked" });
    expect(data.reviews[0]!.status).toBe("awaiting_approval");
  });
});

describe("other inbox actions", () => {
  it("skips a review", async () => {
    const { deps, data } = setup();
    expect(await skipReview(deps, OWNER, "rev-1")).toEqual({ ok: true });
    expect(data.reviews[0]!.status).toBe("skipped");
    expect(await skipReview(deps, SUGGESTER, "rev-1")).toEqual({ ok: false, reason: "not_allowed" });
  });

  it("keeps a flagged old reply when the owner says so", async () => {
    const { deps, data } = setup();
    data.reviews[0] = review({ status: "had_reply", existingReply: "Glad your crown healed!", existingReplyRisky: true });
    expect(await keepExistingReply(deps, OWNER, "rev-1")).toEqual({ ok: true });
    expect(data.reviews[0]!.existingReplyRisky).toBe(false);
  });

  it("replaces a flagged old reply with a safe one", async () => {
    const { deps, data } = setup();
    data.reviews[0] = review({ status: "had_reply", existingReply: "Glad your crown healed!", existingReplyRisky: true });
    expect(await approveDraft(deps, OWNER, "rev-1", "draft-1")).toMatchObject({ ok: true });
    expect(data.reviews[0]!.status).toBe("approved");
  });
});
