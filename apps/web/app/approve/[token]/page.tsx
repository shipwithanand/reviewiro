import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { Stars } from "@/components/inbox/bits";
import { SubmitButton } from "@/components/inbox/SubmitButton";
import { inboxDeps } from "@/lib/inbox/deps";
import { type ApprovalLinkView, readApprovalLink } from "@/lib/inbox/service";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { approveLinkAction } from "./actions";

/**
 * The page an approval email opens. Opening it never approves anything
 * (email scanners open links too). It shows the reply and one big button;
 * the button's POST uses the link up.
 */
export default async function ApprovePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  await connection();
  const { token } = await params;
  const { result } = await searchParams;

  let view: ApprovalLinkView;
  try {
    view = isSupabaseConfigured() ? await readApprovalLink(inboxDeps(), decodeURIComponent(token)) : { state: "invalid" };
  } catch (error) {
    console.error(error);
    view = { state: "invalid" };
  }

  return (
    <div className="approve-page">
      <header className="approve-top">
        <Logo />
      </header>
      <main className="approve-card">{body(view, token, result)}</main>
      <p className="approve-foot muted">Reviewiro checks every reply before it posts, so nothing private goes public.</p>
    </div>
  );
}

function body(view: ApprovalLinkView, token: string, result?: string) {
  type Full = Extract<ApprovalLinkView, { reply: string }>;
  if (view.state === "expired") {
    return (
      <>
      <Message title="This link has expired" icon="!">
        Approval links work for 24 hours, so an old email can&apos;t post anything. The reply is still waiting in your
        inbox.
      </Message>
      <InboxLink label="Open your inbox" />
      </>
    );
  }
  if (view.state === "invalid") {
    return (
      <>
      <Message title="This link doesn't work" icon="!">
        It may have been cut off by your email app. Open your inbox to find the review.
      </Message>
      <InboxLink label="Open your inbox" />
      </>
    );
  }

  const v = view as Full;
  const review = (
    <div className="approve-review">
      <p className="approve-who">
        <strong>{v.reviewerName ?? "Anonymous"}</strong> <Stars rating={v.starRating} />
        <span className="muted">
          {" "}
          · {v.businessName}
          {v.locationTitle ? `, ${v.locationTitle}` : ""}
        </span>
      </p>
      <blockquote className="review-text">{v.reviewText ? `“${v.reviewText}”` : "Rating only, no words."}</blockquote>
      <p className="ob-section-label">Your reply</p>
      <div className="reply-box pre">{v.reply}</div>
    </div>
  );

  if (view.state === "approved") {
    return (
      <>
        <div className="approve-done">
          <span className="done-icon" aria-hidden="true">
            ✓
          </span>
          <h1>Approved</h1>
          <p className="muted">
            {result === "approved" ? "Thank you! " : "This reply was already approved. "}
            It posts to Google as soon as your profile is connected, and we&apos;ll let you know if Google holds it.
          </p>
        </div>
        {review}
        <InboxLink reviewId={v.reviewId} label="Open your inbox" />
      </>
    );
  }

  if (view.state === "handled") {
    return (
      <>
        <Message title="Already taken care of" icon="✓">
          Someone replied another way, or this draft was replaced by a newer one. Nothing more to do here.
        </Message>
        <InboxLink reviewId={v.reviewId} label="Open your inbox" />
      </>
    );
  }

  const problem =
    result === "blocked"
      ? "This reply can't be posted as is. Open it in Reviewiro to fix the highlighted words."
      : result === "not_allowed"
        ? "Your role can't approve replies. Ask the owner to approve it."
        : result === "error"
          ? "Something went wrong on our side. Please try again."
          : null;

  return (
    <>
      <h1 className="approve-title">Approve this reply?</h1>
      {review}
      {problem && (
        <p className="form-message" role="alert">
          {problem}
        </p>
      )}
      <form action={approveLinkAction} className="approve-form">
        <input type="hidden" name="token" value={decodeURIComponent(token)} />
        <SubmitButton className="btn btn-primary btn-block btn-xl" pendingLabel="Approving…">
          Approve and post ✓
        </SubmitButton>
      </form>
      <InboxLink reviewId={v.reviewId} label="Edit in Reviewiro" ghost />
      <p className="approve-small muted">One tap, no sign-in needed. This link works once.</p>
    </>
  );
}

function Message({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="approve-done">
      <span className={`done-icon${icon === "!" ? " done-icon-warn" : ""}`} aria-hidden="true">
        {icon}
      </span>
      <h1>{title}</h1>
      <p className="muted">{children}</p>
    </div>
  );
}

function InboxLink({ reviewId, label, ghost }: { reviewId?: string; label: string; ghost?: boolean }) {
  return (
    <Link href={reviewId ? `/inbox?r=${reviewId}` : "/inbox"} className={`btn ${ghost ? "btn-ghost" : "btn-primary"} btn-block approve-secondary`}>
      {label}
    </Link>
  );
}
