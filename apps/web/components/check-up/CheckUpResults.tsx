"use client";

import { useState } from "react";
import type { Check, Grade } from "@reviewiro/core";
import { WaitlistForm } from "@/components/WaitlistForm";
import type { CheckUpView } from "@/lib/check-up/service";
import { ScoreRing } from "./ScoreRing";

const GRADE_LABEL: Record<Grade, string> = { fix: "Fix first", worth: "Worth fixing", good: "Looks good" };

/** Where to change things. Opens the owner's own Google profile manager. */
const GOOGLE_PROFILE_URL = "https://business.google.com/";

/**
 * The results. The top answers three questions at a glance: how am I doing
 * (score ring + one line), what to do (headline + grade counts), and am I
 * behind the businesses I'm up against (the top-3 comparison).
 */
export function CheckUpResults({ view }: { view: CheckUpView }) {
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);
  const { result, business, phrase } = view;
  const { counts, score, level, headline } = result;
  const groups: Grade[] = ["fix", "worth", "good"];
  const c = result.comparison;

  return (
    <div className="container cu-results">
      <p className="cu-print-only">Reviewiro · Free Google profile check-up · reviewiro.com/check-up</p>
      <div className="cu-results-head">
        <div>
          <p className="cu-small muted">
            {business.name} · {business.address} · search “{phrase}”
          </p>
          <p className="cu-fine-left" suppressHydrationWarning>
            Checked {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} from your public
            Google profile (data: Google Maps). This is our check-up, not a Google score.
          </p>
        </div>
        <div className="cu-row-btns">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            Download PDF
          </button>
          <a className="btn btn-ghost btn-sm" href="/check-up">
            Check another business
          </a>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true))}
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </div>

      <section className="card cu-summary" aria-label="Summary">
        <div className="cu-score-side">
          <ScoreRing score={score} />
          <div>
            <p className="cu-level-line">{level}</p>
            <h1 className="cu-headline">{headline}</h1>
            <div className="cu-counts">
              {groups.map((g) => (
                <a key={g} href={`#${g}`} className={`cu-count cu-count-${g}`}>
                  <b>{counts[g]}</b>
                  <span>{GRADE_LABEL[g]}</span>
                </a>
              ))}
            </div>
            <p className="cu-legend">Score from the {result.checks.length} checks we can see from outside. Fixing the red ones first raises it most.</p>
          </div>
        </div>

        <div className="cu-compare">
          <h2>
            You vs the top {c.count || 3} for “{phrase}” near you
          </h2>
          {c.count > 0 && c.neighbors.reviewCount !== null && (
            <ReviewBars you={c.you.reviewCount ?? 0} them={c.neighbors.reviewCount} />
          )}
          {c.count > 0 ? (
            <table>
              <thead>
                <tr>
                  <th />
                  <th>You</th>
                  <th>Top {c.count} average</th>
                </tr>
              </thead>
              <tbody>
                <Row label="Star rating" you={c.you.rating ? `${c.you.rating.toFixed(1)} ★` : "–"} them={c.neighbors.rating ? `${c.neighbors.rating.toFixed(1)} ★` : "–"} behind={(c.you.rating ?? 0) < (c.neighbors.rating ?? 0) - 0.15} />
                {c.you.holidayHours !== null && (
                  <Row label="Holiday hours set" you={c.you.holidayHours ? "Yes" : "No"} them={c.neighbors.holidayHours ?? "–"} behind={!c.you.holidayHours} />
                )}
                <Row label="Photos" you={c.you.photos} them={c.neighbors.photos ?? "–"} behind={c.you.photos !== "10+" && c.neighbors.photos === "10+"} />
              </tbody>
            </table>
          ) : null}
          <p className="cu-soft">
            <strong>In one line:</strong> {c.summary}
          </p>
          {view.comparedWith.length > 0 && <p className="cu-fine-left">Compared with {joinNames(view.comparedWith)}.</p>}
        </div>
      </section>

      <div className="cu-columns">
        <div>
          {groups.map((g) => {
            const checks = result.checks.filter((check) => check.grade === g);
            if (checks.length === 0) return null;
            return (
              <div key={g} id={g} className="cu-group">
                <h2 className="cu-group-title">
                  <span className={`cu-dot cu-bar-${g}`} aria-hidden="true" />
                  {GRADE_LABEL[g]}
                </h2>
                {checks.map((check) => (g === "good" ? <GoodRow key={check.id} check={check} /> : <Issue key={check.id} check={check} />))}
              </div>
            );
          })}
        </div>

        <aside className="cu-side">
          <div className="card cu-cant-see">
            <h2>What we can’t see from outside</h2>
            <p className="cu-small muted">Google doesn’t share these publicly. Worth a quick look yourself:</p>
            <ul>
              <li>Extra categories (you can have up to 9)</li>
              <li>Your description, menu or services</li>
              <li>Posts and offers</li>
              <li>Whether every review has a reply</li>
            </ul>
          </div>

          <div className="cu-cta">
            <h2>Want this kept up for you?</h2>
            <p>Reviewiro drafts a warm, safe reply to every Google review. You approve each one with one tap from your email.</p>
            <button type="button" className="btn btn-mint cu-go" onClick={() => setJoining(true)}>
              Get early access
            </button>
          </div>
        </aside>
      </div>

      {joining && (
        <div className="cu-modal-back" role="presentation" onClick={() => setJoining(false)}>
          <div className="cu-modal" role="dialog" aria-modal="true" aria-labelledby="cu-join-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="cu-close" aria-label="Close" onClick={() => setJoining(false)}>
              ×
            </button>
            <p className="label cu-kicker">Get early access</p>
            <h2 id="cu-join-title" className="cu-modal-title">
              Let Reviewiro help with your reviews
            </h2>
            <p className="muted" style={{ margin: "8px 0 18px" }}>
              Warm, safe reply drafts for every Google review, approved with one tap. We’ll invite you when your spot opens.
            </p>
            <WaitlistForm source="check-up" compact placeId={business.id} recheckOption />
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewBars({ you, them }: { you: number; them: number }) {
  const max = Math.max(you, them, 1);
  return (
    <div className="cu-reviews" aria-label={`Reviews: you ${you}, top 3 average ${them}`}>
      <p className="cu-small muted">Reviews</p>
      <div className="cu-rbar">
        <span>You</span>
        <div><i className={you < them * 0.9 ? "cu-rfill-behind" : "cu-rfill-you"} style={{ width: `${(you / max) * 100}%` }} /></div>
        <b>{you.toLocaleString("en-US")}</b>
      </div>
      <div className="cu-rbar">
        <span>Top 3</span>
        <div><i className="cu-rfill-them" style={{ width: `${(them / max) * 100}%` }} /></div>
        <b>{them.toLocaleString("en-US")}</b>
      </div>
    </div>
  );
}

function Row({ label, you, them, behind }: { label: string; you: string; them: string; behind: boolean }) {
  return (
    <tr>
      <td>{label}</td>
      <td className={behind ? "t-fix" : "t-good"}>
        <strong>{you}</strong>
      </td>
      <td>{them}</td>
    </tr>
  );
}

function Issue({ check }: { check: Check }) {
  return (
    <article className={`cu-issue cu-issue-${check.grade}`}>
      <span className={`cu-pill ${check.grade}`}>
        {GRADE_LABEL[check.grade]} · {check.kind === "ranking" ? "Helps you show up" : "Helps you get chosen"}
      </span>
      <h3>{check.title}</h3>
      <p>{check.why}</p>
      {check.how && (
        <p className="cu-how">
          <strong>How:</strong> {check.how}
        </p>
      )}
      {check.caveat && <p className="cu-caveat">{check.caveat}</p>}
      {check.how &&
        (check.grade === "fix" ? (
          <a className="btn btn-primary btn-sm cu-open" href={GOOGLE_PROFILE_URL} target="_blank" rel="noreferrer">
            Open my Google profile
          </a>
        ) : (
          <a className="cu-open-link" href={GOOGLE_PROFILE_URL} target="_blank" rel="noreferrer">
            Open my Google profile →
          </a>
        ))}
    </article>
  );
}

function GoodRow({ check }: { check: Check }) {
  return (
    <details className="cu-good">
      <summary>
        <span className="check">✓</span> {check.title}
      </summary>
      <p>{check.why}</p>
      {check.caveat && <p className="cu-caveat">{check.caveat}</p>}
    </details>
  );
}

function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
