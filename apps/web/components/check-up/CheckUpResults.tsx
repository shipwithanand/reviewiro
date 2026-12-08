"use client";

import { useState } from "react";
import type { Check, Grade } from "@reviewiro/core";
import { WaitlistForm } from "@/components/WaitlistForm";
import type { CheckUpView } from "@/lib/check-up/service";
import { GradeBar } from "./GradeBar";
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
  const tone = score >= 70 ? "good" : score >= 40 ? "worth" : "fix";
  const allGood = counts.fix === 0 && counts.worth === 0;
  const groups: Grade[] = ["fix", "worth", "good"];
  const c = result.comparison;

  return (
    <div className="container cu-results">
      <p className="cu-print-only">Reviewiro · Free Google profile check-up · reviewiro.com/check-up</p>
      <section className="card cu-top" aria-label="Your check-up">
        <div className="cu-top-text">
          <p className="cu-eyebrow">Google profile check-up</p>
          <h1 className="cu-biz">{business.name}</h1>
          <p className="cu-meta" suppressHydrationWarning>
            {shortAddress(business.address)} <span aria-hidden="true">·</span> Search “{phrase}” <span aria-hidden="true">·</span>{" "}
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
          <div className="cu-row-btns cu-top-btns">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <DownloadIcon /> Download PDF
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true))}
            >
              <LinkIcon /> {copied ? "Link copied" : "Copy link"}
            </button>
            <a className="btn btn-ghost btn-sm" href="/check-up">
              Check another business
            </a>
          </div>
        </div>
        <div className="cu-top-score">
          <ScoreRing score={score} />
          <div>
            <p className="cu-top-level">Your score</p>
            <p className="cu-fine-left">
              Score from the {result.checks.length} checks we can see on Google.
            </p>
          </div>
        </div>
      </section>

      <section className="card cu-summary" aria-label="Summary">
        <div>
          <span className={`cu-pill ${tone} cu-level`}>{level}</span>
          <h2 className="cu-headline">{headline}</h2>
          <GradeBar counts={counts} />
          <div className="cu-counts">
            {groups.map((g) => (
              <a key={g} href={`#${g}`} className={`cu-count cu-count-${g}`}>
                <b>{counts[g]}</b>
                <span>{GRADE_LABEL[g]}</span>
              </a>
            ))}
          </div>
          <p className="cu-legend">
            <strong className="t-fix">Fix first</strong> hurts how often you show up, or puts people off.{" "}
            <strong className="t-worth">Worth fixing</strong> helps you get chosen. <strong className="t-good">Looks good</strong>{" "}
            needs nothing.
          </p>
        </div>

        <div className="cu-compare">
          <h2>
            You vs the top {c.count || 3} for “{phrase}” near you
          </h2>
          {view.rankDepth > 0 && (
            <p className={`cu-rank ${view.rank && view.rank <= 3 ? "cu-rank-top" : ""}`}>
              {view.rank ? (
                <>
                  You’re <b>#{view.rank}</b> on Google for “{phrase}” near you
                </>
              ) : (
                <>
                  You’re <b>not in the top {view.rankDepth}</b> on Google for “{phrase}” near you
                </>
              )}
              <span>Searched from your address. Customers in other spots may see a different order.</span>
            </p>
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
                <Row
                  label="Reviews"
                  you={c.you.reviewCount?.toLocaleString("en-US") ?? "–"}
                  them={c.neighbors.reviewCount?.toLocaleString("en-US") ?? "–"}
                  behind={(c.you.reviewCount ?? 0) < (c.neighbors.reviewCount ?? 0) * 0.9}
                />
                <Row
                  label="Star rating"
                  you={c.you.rating ? `${c.you.rating.toFixed(1)} ★` : "–"}
                  them={c.neighbors.rating ? `${c.neighbors.rating.toFixed(1)} ★` : "–"}
                  behind={(c.you.rating ?? 0) < (c.neighbors.rating ?? 0) - 0.15}
                />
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
          <p className="cu-attribution">Business details from Google Maps</p>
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
                {g === "good" && allGood && (
                  <div className="cu-keep">
                    <h3>To stay ahead</h3>
                    <ul>
                      <li>Ask every customer for a review, a few each week.</li>
                      <li>Set holiday hours a week or two before each holiday.</li>
                      <li>Add a few new photos every month.</li>
                      <li>Reply to every review, happy or not.</li>
                    </ul>
                  </div>
                )}
                {checks.map((check) => (g === "good" ? <GoodRow key={check.id} check={check} open={allGood} /> : <Issue key={check.id} check={check} />))}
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

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" strokeLinecap="round" />
    </svg>
  );
}

/** "1000 Lower Shiloh Way, Morrisville, NC 27560, USA" → "Morrisville, NC" */
function shortAddress(address: string): string {
  const parts = address.split(",").map((p) => p.trim()).filter((p) => p && p !== "USA" && p !== "United States");
  if (parts.length < 2) return address;
  const city = parts[parts.length - 2]!;
  const state = parts[parts.length - 1]!.replace(/\s*\d{5}(-\d{4})?$/, "");
  return `${city}, ${state}`;
}

function Issue({ check }: { check: Check }) {
  return (
    <article className={`cu-issue cu-issue-${check.grade}`}>
      <div className="cu-issue-top">
        <span className={`cu-pill ${check.grade}`}>
          {GRADE_LABEL[check.grade]} · {check.kind === "ranking" ? "Helps you show up" : "Helps you get chosen"}
        </span>
        {check.gain > 0 && <span className="cu-gain">+{check.gain} points if fixed</span>}
      </div>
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

function GoodRow({ check, open }: { check: Check; open: boolean }) {
  return (
    <details className="cu-good" open={open}>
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
