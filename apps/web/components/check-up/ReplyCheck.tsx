"use client";

import { useState } from "react";
import { type CheckReplyResult, INDUSTRIES, type Industry, checkReply, templateReply } from "@reviewiro/core";

export interface ReplyCheckOutcome {
  blocked: number;
  warned: number;
}

/**
 * Paste a reply you've posted; the same checkReply() that guards every
 * Reviewiro reply marks the problems and offers a safe version. Runs in the
 * browser: the text never leaves the page.
 */
export function ReplyCheck({
  industry: startIndustry,
  businessName,
  phone,
  onChecked,
}: {
  industry: Industry;
  businessName: string;
  phone: string | null;
  onChecked: (outcome: ReplyCheckOutcome | null) => void;
}) {
  const [text, setText] = useState("");
  const [industry, setIndustry] = useState<Industry>(startIndustry);
  const [unhappy, setUnhappy] = useState(false);
  const [result, setResult] = useState<{ text: string; check: CheckReplyResult; safe: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function run(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    const check = checkReply(text, { industry, business: { phones: phone ? [phone] : [] } });
    const safe = templateReply(
      { starRating: unhappy ? 2 : 5, comment: "(review)" },
      { name: businessName, industry, tone: "warm", phone },
    );
    setResult({ text, check, safe });
    setCopied(false);
    onChecked({
      blocked: check.issues.filter((i) => i.severity === "block").length,
      warned: check.issues.filter((i) => i.severity === "warn").length,
    });
  }

  function reset() {
    setResult(null);
    setText("");
    onChecked(null);
  }

  if (result) {
    const blocks = result.check.issues.filter((i) => i.severity === "block");
    const warns = result.check.issues.filter((i) => i.severity === "warn");
    return (
      <div className="card cu-reply" id="reply-check">
        <p className="label cu-kicker">Reply check</p>
        <h2 className="cu-reply-title">
          {blocks.length > 0 ? "Change this reply" : warns.length > 0 ? "OK to leave up, with one thing to think about" : "This reply looks fine"}
        </h2>
        <p className="cu-reply-text">
          <Highlighted text={result.text} check={result.check} />
        </p>
        {result.check.issues.length > 0 && (
          <ul className="cu-issues">
            {result.check.issues.map((issue, i) => (
              <li key={i}>
                <span className={`cu-pill ${issue.severity === "block" ? "fix" : "worth"}`}>
                  {issue.severity === "block" ? "Change" : "Think about"}
                </span>
                <span>
                  {issue.match.trim() && <strong>“{issue.match.trim()}”</strong>} {issue.message}
                </span>
              </li>
            ))}
          </ul>
        )}
        {blocks.length > 0 && (
          <>
            <p className="cu-small" style={{ fontWeight: 600, margin: "14px 0 6px" }}>
              A safe version
            </p>
            <p className="cu-safe">{result.safe}</p>
          </>
        )}
        <div className="cu-row-btns">
          {blocks.length > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigator.clipboard?.writeText(result.safe).then(() => setCopied(true))}
            >
              {copied ? "Copied" : "Copy safe version"}
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            Check another reply
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card cu-reply" id="reply-check" onSubmit={run}>
      <p className="label cu-kicker">Reply check</p>
      <h2 className="cu-reply-title">Paste a reply you’ve posted on Google</h2>
      <p className="cu-small muted">Checked with the same rules Reviewiro uses before any reply posts. It stays on this page.</p>
      <label className="cu-sr" htmlFor="cu-reply-text">
        Your reply
      </label>
      <textarea
        id="cu-reply-text"
        className="cu-input cu-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Thanks so much for the kind words, Jamie!…"
        maxLength={4096}
        rows={4}
      />
      <div className="cu-reply-options">
        <label>
          <span className="cu-small muted">Rules for</span>
          <select className="cu-input cu-select" value={industry} onChange={(e) => setIndustry(e.target.value as Industry)}>
            {Object.entries(INDUSTRIES).map(([key, value]) => (
              <option key={key} value={key}>
                {value.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="cu-mood">
          <legend className="cu-small muted">The review was</legend>
          <button type="button" className={`cu-chip${!unhappy ? " on" : ""}`} onClick={() => setUnhappy(false)}>
            Happy
          </button>
          <button type="button" className={`cu-chip${unhappy ? " on" : ""}`} onClick={() => setUnhappy(true)}>
            Unhappy
          </button>
        </fieldset>
      </div>
      <button className="btn btn-primary btn-sm" type="submit" disabled={!text.trim()}>
        Check this reply
      </button>
    </form>
  );
}

function Highlighted({ text, check }: { text: string; check: CheckReplyResult }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  check.issues.forEach((issue, i) => {
    if (issue.start < at || issue.end <= issue.start) return;
    parts.push(text.slice(at, issue.start));
    parts.push(
      <mark key={i} className={issue.severity === "block" ? "cu-mark-fix" : "cu-mark-worth"}>
        {text.slice(issue.start, issue.end)}
      </mark>,
    );
    at = issue.end;
  });
  parts.push(text.slice(at));
  return <>{parts}</>;
}
