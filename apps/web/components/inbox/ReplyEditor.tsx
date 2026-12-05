"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { checkReply, type Industry, INDUSTRIES, rulePackFor, ruleStates } from "@reviewiro/core";
import { safeVersionAction, saveReplyAction, type SaveState } from "@/app/(app)/inbox/actions";
import { Highlighted, IssueList } from "./bits";
import { SubmitButton } from "./SubmitButton";

interface Props {
  reviewId: string;
  initialText: string;
  industry: Industry;
  /** The business's own numbers: the only ones a reply may include. */
  phones: string[];
  canApprove: boolean;
  /** Where to go back to. */
  tab: "needs_reply" | "needs_fix";
}

/**
 * The reply editor. Checks as you type with the same checkReply() the server
 * uses, marks blocked words, and offers a safe version with the same feeling.
 * The server checks again before anything is approved.
 */
export function ReplyEditor({ reviewId, initialText, industry, phones, canApprove, tab }: Props) {
  const [text, setText] = useState(initialText);
  const [safe, setSafe] = useState<{ for: string; text: string | null } | null>(null);
  const [state, formAction] = useActionState<SaveState, FormData>(saveReplyAction, {});
  const backdrop = useRef<HTMLDivElement>(null);

  const check = useMemo(() => checkReply(text, { industry, business: { phones } }), [text, industry, phones]);
  const blocks = check.issues.filter((i) => i.severity === "block");
  const warnings = check.issues.filter((i) => i.severity === "warn");
  const strict = rulePackFor(industry) === "strict";

  // Ask for a safe version once typing pauses on a reply that can't be posted.
  useEffect(() => {
    if (check.ok || !text.trim()) return;
    if (safe?.for === text) return;
    const timer = setTimeout(async () => {
      const suggestion = await safeVersionAction(reviewId, text);
      setSafe({ for: text, text: suggestion });
    }, 700);
    return () => clearTimeout(timer);
  }, [check.ok, text, reviewId, safe?.for]);

  const safeText = !check.ok ? (safe?.text ?? null) : null;
  const loadingSafe = !check.ok && text.trim() !== "" && safe?.for !== text;
  const postLabel = canApprove ? "Post my version ✓" : "Send for approval";

  return (
    <div className="editor-grid">
      <div className="editor-main">
        <label htmlFor="reply" className="ob-section-label">
          Edit your reply
        </label>
        <div className={`editor${check.ok ? "" : " editor-risk"}`}>
          <div className="editor-backdrop" ref={backdrop} aria-hidden="true">
            <Highlighted text={text} issues={check.issues} />
            {"\n"}
          </div>
          <textarea
            id="reply"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onScroll={(e) => {
              if (backdrop.current) backdrop.current.scrollTop = e.currentTarget.scrollTop;
            }}
            rows={6}
            spellCheck
            aria-describedby="reply-status"
          />
        </div>

        <div id="reply-status" aria-live="polite">
          {blocks.length > 0 ? (
            <div className="callout callout-risk">
              <p className="callout-title">This reply can&apos;t be posted yet</p>
              <IssueList issues={blocks} />
            </div>
          ) : warnings.length > 0 ? (
            <div className="callout callout-warn">
              <p className="callout-title">Good to post. Worth a second look:</p>
              <IssueList issues={warnings} />
            </div>
          ) : (
            text.trim() && <p className="ok-line">✓ Passes every {INDUSTRIES[industry].label.toLowerCase()} rule</p>
          )}
        </div>

        {!check.ok && (
          <div className="callout callout-ok" aria-live="polite">
            <p className="fix-label">Safe version, same feeling</p>
            {safeText ? <p className="pre">{safeText}</p> : <p className="muted">{loadingSafe ? "Writing a safe version…" : "No suggestion this time. Try removing the highlighted words."}</p>}
          </div>
        )}

        {state.message && (
          <p className="form-message" role="alert">
            {state.message}
          </p>
        )}

        <div className="actions">
          {!check.ok && safeText && (
            <form action={formAction}>
              <input type="hidden" name="reviewId" value={reviewId} />
              <input type="hidden" name="tab" value={tab} />
              <input type="hidden" name="source" value="safe_rewrite" />
              <input type="hidden" name="text" value={safeText} />
              <SubmitButton pendingLabel="Saving…">{canApprove ? "Use safe version and post ✓" : "Send safe version for approval"}</SubmitButton>
            </form>
          )}
          <form action={formAction}>
            <input type="hidden" name="reviewId" value={reviewId} />
            <input type="hidden" name="tab" value={tab} />
            <input type="hidden" name="source" value="human" />
            <input type="hidden" name="text" value={text} />
            <SubmitButton className={check.ok ? "btn btn-primary" : "btn btn-ghost"} disabled={!check.ok} pendingLabel="Saving…">
              {postLabel}
            </SubmitButton>
          </form>
          <Link href={`/inbox?tab=${tab}&r=${reviewId}`} className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </div>

      <aside className="editor-side">
        <div className="panel">
          <h2>{INDUSTRIES[industry].label} rules</h2>
          <p className="muted small">Checked as you type. The post button unlocks once these pass.</p>
          <ul className="rule-list">
            {ruleStates(industry, check).map((rule) => (
              <li key={rule.rule} className={`rule rule-${rule.state}`}>
                <span className={`mark ${rule.state === "pass" ? "mark-yes" : rule.state === "warn" ? "mark-warn" : "mark-no"}`} aria-hidden="true">
                  {rule.state === "pass" ? "✓" : "!"}
                </span>
                <span>
                  {rule.label}
                  <span className="sr-only">{rule.state === "pass" ? " (passes)" : rule.state === "warn" ? " (worth a look)" : " (blocked)"}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        {strict && (
          <div className="panel">
            <h2>Why this matters</h2>
            <p className="muted small">
              {["dental", "medical", "vet"].includes(industry)
                ? "Confirming someone is a patient in a public reply can count as sharing their health details, even if they mentioned it first."
                : "Confirming someone is a client in a public reply can reveal private details, even if they mentioned it first."}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
