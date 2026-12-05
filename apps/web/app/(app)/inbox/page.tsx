import Link from "next/link";
import { redirect } from "next/navigation";
import { INDUSTRIES, rulePackFor } from "@reviewiro/core";
import type { InboxTab } from "@reviewiro/db";
import { AppShell } from "@/components/inbox/AppShell";
import { Highlighted, IssueList, Stars, timeAgo } from "@/components/inbox/bits";
import { SubmitButton } from "@/components/inbox/SubmitButton";
import { requireSession } from "@/lib/auth/session";
import { inboxDeps } from "@/lib/inbox/deps";
import { type InboxData, type InboxItem, loadInbox } from "@/lib/inbox/read";
import { sampleReviewsEnabled, seedSampleReviews } from "@/lib/inbox/seed";
import { canApprove } from "@/lib/inbox/service";
import { currentStep, homePath } from "@/lib/onboarding/steps";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { approveAction, approveAllAction, keepAction, skipAction } from "./actions";

const TABS: { id: InboxTab; label: string }[] = [
  { id: "needs_reply", label: "Needs reply" },
  { id: "needs_fix", label: "Needs a fix" },
  { id: "replied", label: "Replied" },
];

/** What just happened, from the ?done= the actions send back. */
function flash(done: string | undefined): { text: string; tone: "ok" | "info" } | null {
  if (!done) return null;
  if (done === "approved") return { text: "Approved ✓ It posts to Google as soon as your profile is connected.", tone: "ok" };
  if (done.startsWith("approved_")) {
    const n = Number(done.slice(9));
    return n > 0
      ? { text: `Approved ${n} ${n === 1 ? "reply" : "replies"} ✓ They post as soon as Google is connected.`, tone: "ok" }
      : { text: "Nothing to approve. Every 5★ draft was already handled.", tone: "info" };
  }
  if (done === "sent") return { text: "Sent to the owner for approval ✓", tone: "ok" };
  if (done === "skipped") return { text: "Skipped. It won't get a reply.", tone: "info" };
  if (done === "kept") return { text: "Kept as is. We won't flag it again.", tone: "info" };
  if (done === "already_done") return { text: "That one was already handled.", tone: "info" };
  if (done === "blocked") return { text: "That reply can't be posted as is. Open it to fix the highlighted words.", tone: "info" };
  if (done === "not_allowed") return { text: "Only the owner or someone who can approve can post replies.", tone: "info" };
  return null;
}

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; r?: string; done?: string }>;
}) {
  const { user, state } = await requireSession();
  if (!state || currentStep(state) !== "done") redirect(homePath(state));

  if (sampleReviewsEnabled()) {
    await seedSampleReviews(createSupabaseAdminClient(), inboxDeps(), state.orgId);
  }

  const params = await searchParams;
  const tab: InboxTab = TABS.some((t) => t.id === params.tab) ? (params.tab as InboxTab) : "needs_reply";
  const data = await loadInbox(await createSupabaseServerClient(), state.orgId);
  const items = data.items.filter((item) => item.tab === tab);
  const message = flash(params.done);
  const approver = canApprove(state.role);

  return (
    <AppShell businessName={data.org.name} userName={user.displayName ?? user.email} isOwner={state.role === "owner"}>
      <div className="inbox-wrap">
        {message && (
          <p className={`flash flash-${message.tone}`} role="status">
            {message.text}
          </p>
        )}
        {tab === "needs_reply" && <NeedsReplyBanner data={data} approver={approver} />}

        <div className="inbox-head">
          <h1>Reviews</h1>
          <nav className="tabs" aria-label="Inbox">
            {TABS.map((t) => (
              <Link key={t.id} href={`/inbox?tab=${t.id}`} className="tab" aria-current={t.id === tab ? "page" : undefined}>
                {t.label} · {data.counts[t.id]}
              </Link>
            ))}
          </nav>
        </div>

        {data.locations.length === 0 ? (
          <NoReviewsYet />
        ) : tab === "needs_reply" ? (
          <NeedsReply data={data} items={items} selectedId={params.r} approver={approver} />
        ) : tab === "needs_fix" ? (
          <NeedsFix data={data} items={items} approver={approver} />
        ) : (
          <Replied items={items} />
        )}
      </div>
    </AppShell>
  );
}

// ---------------------------------------------------------------- empty state

function NoReviewsYet() {
  return (
    <div className="box empty">
      <h2>Your reviews will show up here</h2>
      <p className="muted">
        Once you connect your Google Business Profile, new reviews arrive here with a safe reply ready. We&apos;ll email you
        each one with an Approve button, so most days you won&apos;t need to open Reviewiro at all.
      </p>
      <button type="button" className="btn btn-primary" disabled>
        Connect Google · coming soon
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- Needs reply

function NeedsReplyBanner({ data, approver }: { data: InboxData; approver: boolean }) {
  const waiting = data.items.filter((i) => i.tab === "needs_reply");
  if (waiting.length === 0) return null;
  const ready = waiting.filter((i) => i.draft?.ok);
  const fiveStar = ready.filter((i) => i.starRating === 5 && !i.draft!.issues.length);
  const n = waiting.length;
  return (
    <div className="banner">
      <p>
        <strong>
          {n} {n === 1 ? "review needs" : "reviews need"} a reply.
        </strong>{" "}
        {ready.length === n
          ? `Each has a safe draft. About 10 seconds each.`
          : `${ready.length} ${ready.length === 1 ? "has" : "have"} a safe draft ready.`}
      </p>
      {approver && fiveStar.length > 1 && (
        <form action={approveAllAction}>
          {fiveStar.map((i) => (
            <input key={i.id} type="hidden" name="pair" value={`${i.id}:${i.draft!.id}`} />
          ))}
          <SubmitButton className="btn btn-mint" pendingLabel="Approving…">
            {fiveStar.length === 2 ? "Approve both 5★ drafts" : `Approve all ${fiveStar.length} 5★ drafts`}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}

function NeedsReply({
  data,
  items,
  selectedId,
  approver,
}: {
  data: InboxData;
  items: InboxItem[];
  selectedId?: string;
  approver: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="box empty">
        <h2>All caught up ✓</h2>
        <p className="muted">Every review has a reply. We&apos;ll email you when a new one comes in.</p>
      </div>
    );
  }
  const selected = items.find((i) => i.id === selectedId) ?? items[0]!;
  const index = items.indexOf(selected);
  const next = items[index + 1] ?? items[index - 1];

  return (
    <div className="split" data-selected={selectedId ? "true" : "false"}>
      <ul className="review-list" aria-label="Reviews that need a reply">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/inbox?tab=needs_reply&r=${item.id}`}
              className="review-row"
              aria-current={item.id === selected.id ? "true" : undefined}
            >
              <span className="row-top">
                <strong>{item.reviewerName ?? "Anonymous"}</strong> <Stars rating={item.starRating} />
                <span className="row-time">{timeAgo(item.createdAt)}</span>
              </span>
              <span className="row-text">{item.comment ?? "Rating only, no words."}</span>
              <span className="row-tags">
                {item.locationTitle && <span className="chip">{item.locationTitle}</span>}
                {item.draft?.ok ? (
                  <span className="chip chip-ok">{item.status === "awaiting_approval" ? "Emailed you" : "Draft ready"}</span>
                ) : (
                  <span className="chip chip-risk">Needs your words</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <ReviewDetail data={data} item={selected} nextId={next?.id} approver={approver} />
    </div>
  );
}

function ReviewDetail({
  data,
  item,
  nextId,
  approver,
}: {
  data: InboxData;
  item: InboxItem;
  nextId?: string;
  approver: boolean;
}) {
  const industry = data.org.industry ?? "other";
  const strict = rulePackFor(industry) === "strict";
  const draft = item.draft;
  const warnings = draft?.issues.filter((i) => i.severity === "warn") ?? [];
  const blocks = draft?.issues.filter((i) => i.severity === "block") ?? [];

  return (
    <article className="detail" aria-label={`Review from ${item.reviewerName ?? "Anonymous"}`}>
      <Link href="/inbox?tab=needs_reply" className="back-link only-mobile">
        ← All reviews
      </Link>
      <div className="detail-head">
        <div>
          <h2>
            {item.reviewerName ?? "Anonymous"} <Stars rating={item.starRating} />
          </h2>
          <p className="meta">
            Google{item.locationTitle ? ` · ${item.locationTitle}` : ""} · {timeAgo(item.createdAt)}
          </p>
        </div>
        {draft?.ok ? (
          <span className="badge badge-ok">✓ {strict ? "Privacy-safe" : "Good to go"}</span>
        ) : (
          <span className="badge badge-risk">Needs your words</span>
        )}
      </div>

      <blockquote className="review-text">{item.comment ? `“${item.comment}”` : "Rating only, no words."}</blockquote>

      <div className="reply-head">
        <span className="ob-section-label">Your reply</span>
        <span className="rules-on">{INDUSTRIES[industry].label} rules on</span>
      </div>

      {draft ? (
        <div className={`reply-box${draft.ok ? "" : " reply-box-risk"}`}>
          <Highlighted text={draft.body} issues={draft.issues} />
        </div>
      ) : (
        <div className="reply-box reply-box-empty muted">No draft yet. Write one and we&apos;ll check it as you type.</div>
      )}

      {blocks.length > 0 && (
        <div className="callout callout-risk">
          <p className="callout-title">This reply can&apos;t be posted yet</p>
          <IssueList issues={blocks} />
        </div>
      )}
      {draft?.ok && warnings.length > 0 && (
        <div className="callout callout-warn">
          <p className="callout-title">Worth a second look</p>
          <IssueList issues={warnings} />
        </div>
      )}

      {item.status === "awaiting_approval" && draft?.ok && (
        <p className="note">We emailed this reply for approval. You can approve it here too.</p>
      )}

      <div className="actions">
        {approver && draft?.ok ? (
          <form action={approveAction}>
            <input type="hidden" name="reviewId" value={item.id} />
            <input type="hidden" name="draftId" value={draft.id} />
            <input type="hidden" name="tab" value="needs_reply" />
            {nextId && <input type="hidden" name="next" value={nextId} />}
            <SubmitButton pendingLabel="Approving…">Approve and post ✓</SubmitButton>
          </form>
        ) : null}
        <Link href={`/inbox/${item.id}/edit`} className={`btn ${approver && draft?.ok ? "btn-ghost" : "btn-primary"}`}>
          {draft?.ok ? "Edit" : "Fix the reply"}
        </Link>
        {approver && (
          <form action={skipAction}>
            <input type="hidden" name="reviewId" value={item.id} />
            {nextId && <input type="hidden" name="next" value={nextId} />}
            <SubmitButton className="btn btn-ghost" pendingLabel="Skipping…">
              Skip
            </SubmitButton>
          </form>
        )}
      </div>
      {!approver && <p className="note">You can edit and suggest replies. The owner approves them.</p>}
    </article>
  );
}

// ---------------------------------------------------------------- Needs a fix

function NeedsFix({ data, items, approver }: { data: InboxData; items: InboxItem[]; approver: boolean }) {
  const held = items.filter((i) => i.fix?.kind === "held");
  const risky = items.filter((i) => i.fix?.kind === "risky");
  const strict = rulePackFor(data.org.industry ?? "other") === "strict";

  if (items.length === 0) {
    return (
      <div className="box empty">
        <h2>Nothing to fix ✓</h2>
        <p className="muted">If Google ever holds a reply, or an old reply shares too much, it shows up here with a safe fix.</p>
      </div>
    );
  }

  return (
    <div className="fix-list">
      {held.length > 0 && (
        <div className="fix-section" role="region" aria-labelledby="held-h">
          <h2 id="held-h">Held by Google · {held.length}</h2>
          {held.map((item) => (
            <FixCard key={item.id} item={item} approver={approver} strict={strict} />
          ))}
        </div>
      )}
      {risky.length > 0 && (
        <div className="fix-section" role="region" aria-labelledby="risky-h">
          <h2 id="risky-h">Past replies to check · {risky.length}</h2>
          <p className="muted fix-intro">
            We checked replies posted before you joined. These are still public and{" "}
            {strict ? "may reveal private details about the person." : "break Google's rules for replies."}
          </p>
          {risky.map((item) => (
            <FixCard key={item.id} item={item} approver={approver} strict={strict} />
          ))}
        </div>
      )}
    </div>
  );
}

function FixCard({ item, approver, strict }: { item: InboxItem; approver: boolean; strict: boolean }) {
  const fix = item.fix!;
  const held = fix.kind === "held";
  return (
    <article className="fix-card">
      <div className="fix-top">
        <p>
          <strong>{item.reviewerName ?? "Anonymous"}</strong> <Stars rating={item.starRating} />
          <span className="muted">
            {item.locationTitle ? ` · ${item.locationTitle}` : ""} ·{" "}
            {held && fix.sentAt ? `replied ${timeAgo(fix.sentAt).toLowerCase()}` : "posted before Reviewiro"}
          </span>
        </p>
        <span className={`badge ${held ? "badge-warn" : "badge-risk"}`}>{held ? "Not showing on Google" : strict ? "Reveals private details" : "Breaks Google's rules"}</span>
      </div>
      {held ? (
        <p className="fix-reason">{fix.reason}</p>
      ) : (
        <p className="fix-reason muted">Review: “{item.comment}”</p>
      )}

      <div className="fix-cols">
        <div className={`fix-col ${held ? "fix-col-warn" : "fix-col-risk"}`}>
          <p className="fix-label">{held ? "What was sent" : "Live on Google now"}</p>
          <p>
            <Highlighted text={fix.sent} issues={fix.issues} tone={held ? "held" : "risk"} />
          </p>
          {!held && fix.reason && <p className="fix-why">{fix.reason}</p>}
        </div>
        <div className="fix-col fix-col-ok">
          <p className="fix-label">{held ? "Suggested fix" : "Safe replacement"}</p>
          <p className="pre">{fix.suggestion?.body ?? "Open the editor to write a safe reply."}</p>
        </div>
      </div>

      <div className="actions">
        {approver && fix.suggestion ? (
          <form action={approveAction}>
            <input type="hidden" name="reviewId" value={item.id} />
            <input type="hidden" name="draftId" value={fix.suggestion.id} />
            <input type="hidden" name="tab" value="needs_fix" />
            <SubmitButton pendingLabel="Saving…">{held ? "Resubmit fixed reply ✓" : "Replace reply ✓"}</SubmitButton>
          </form>
        ) : null}
        <Link href={`/inbox/${item.id}/edit`} className="btn btn-ghost">
          Edit first
        </Link>
        {approver && !held && (
          <form action={keepAction}>
            <input type="hidden" name="reviewId" value={item.id} />
            <SubmitButton className="btn btn-plain" pendingLabel="Saving…">
              Keep as is
            </SubmitButton>
          </form>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- Replied

const STATE_LABEL = {
  waiting: { text: "Approved · posts when Google is connected", cls: "pill-wait" },
  checking: { text: "Posted · checking", cls: "pill-wait" },
  live: { text: "Live", cls: "pill-ok" },
  before: { text: "Replied before Reviewiro", cls: "pill-muted" },
} as const;

function Replied({ items }: { items: InboxItem[] }) {
  if (items.length === 0) {
    return (
      <div className="box empty">
        <h2>No replies yet</h2>
        <p className="muted">Replies you approve show up here, with whether Google is showing them.</p>
      </div>
    );
  }
  const monthAgo = Date.now() - 30 * 864e5;
  const recent = items.filter((i) => i.replied?.at && new Date(i.replied.at).getTime() > monthAgo).length;
  const waiting = items.filter((i) => i.replied?.state === "waiting").length;
  const live = items.filter((i) => i.replied?.state === "live" || i.replied?.state === "before").length;

  return (
    <>
      <div className="stats">
        <div className="stat">
          <span className="muted">Replied in the last 30 days</span>
          <strong>{recent}</strong>
        </div>
        <div className="stat">
          <span className="muted">Waiting for Google</span>
          <strong>{waiting}</strong>
        </div>
        <div className="stat">
          <span className="muted">Live on Google</span>
          <strong>
            {live} of {items.length}
          </strong>
        </div>
      </div>
      <div className="table-wrap">
        <table className="replied">
          <thead>
            <tr>
              <th scope="col">Reviewer</th>
              <th scope="col">Our reply</th>
              <th scope="col">Location</th>
              <th scope="col">On Google</th>
              <th scope="col">Approved by</th>
              <th scope="col">When</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const r = item.replied!;
              const label = STATE_LABEL[r.state];
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{item.reviewerName ?? "Anonymous"}</strong>
                    <br />
                    <Stars rating={item.starRating} />
                  </td>
                  <td className="reply-cell">{r.body}</td>
                  <td>{item.locationTitle ?? "—"}</td>
                  <td>
                    <span className={`pill ${label.cls}`}>{label.text}</span>
                  </td>
                  <td>{r.approvedBy ?? "—"}</td>
                  <td className="nowrap">{r.at ? timeAgo(r.at) : timeAgo(item.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
