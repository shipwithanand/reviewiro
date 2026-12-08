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
  const tone = score >= 70 ? "good" : score >= 40 ? "worth" : "fix";
  const nextStep =
    counts.fix > 0
      ? `Start with the ${counts.fix === 1 ? "red item" : `${counts.fix} red items`} below. ${counts.fix === 1 ? "It raises" : "They raise"} your score most.`
      : counts.worth > 0
        ? "Nothing urgent. A few small changes below would help."
        : "Keep doing what you’re doing. Here’s how to stay ahead.";
  const allGood = counts.fix === 0 && counts.worth === 0;
  const groups: Grade[] = ["fix", "worth", "good"];
  const c = result.comparison;

  return (
    <div className="container cu-results">
      <p className="cu-print-only">Reviewiro · Free Google profile check-up · reviewiro.com/check-up</p>
      <header className="cu-results-head">
        <div className="cu-head-text">
          <p className="cu-eyebrow">Google profile check-up</p>
          <h1 className="cu-biz">{business.name}</h1>
          <p className="cu-meta" suppressHydrationWarning>
            {shortAddress(business.address)} <span aria-hidden="true">·</span> Search “{phrase}” <span aria-hidden="true">·</span>{" "}
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <div className="cu-head-actions">
          <button type="button" className="cu-icon-btn" onClick={() => window.print()}>
            <DownloadIcon /> PDF
          </button>
          <button
            type="button"
            className="cu-icon-btn"
            onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true))}
          >
            <LinkIcon /> {copied ? "Copied" : "Copy link"}
          </button>
          <a className="cu-icon-btn" href="/check-up">
            New check-up
          </a>
        </div>
      </header>

      <section className={`cu-hero cu-hero-${tone}`} aria-label="Your score">
        <ScoreRing score={score} />
        <div className="cu-hero-text">
          <p className="cu-hero-level">{level}</p>
          <h2 className="cu-hero-headline">{headline}</h2>
          <p className="cu-hero-sub">{nextStep}</p>
          <ul className="cu-tally" aria-label="Checks by grade">
            {groups.map((g) => (
              <li key={g}>
                <a href={`#${g}`} className={`cu-tally-${g}${counts[g] === 0 ? " cu-tally-zero" : ""}`}>
                  <span className={`cu-tally-dot cu-bar-${g}`} aria-hidden="true" />
                  <b>{counts[g]}</b> {GRADE_LABEL[g].toLowerCase()}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="cu-hero-note">Score from the {result.checks.length} checks we can see on Google. Ours, not Google’s.</p>
      </section>

      {c.count > 0 && (
        <section className="card cu-vs" aria-label="Compared with the top 3">
          <div className="cu-vs-head">
            <h2>
              You vs the top {c.count} for “{phrase}” nearby
            </h2>
            <p className="cu-vs-line">{c.summary}</p>
          </div>
          <div className="cu-vs-grid">
            <Stat
              label="Reviews"
              you={c.you.reviewCount ?? 0}
              them={c.neighbors.reviewCount}
              format={(n) => n.toLocaleString("en-US")}
            />
            <Stat label="Star rating" you={c.you.rating} them={c.neighbors.rating} format={(n) => `${n.toFixed(1)} ★`} max={5} />
            <PhotoStat you={c.you.photos} them={c.neighbors.photos} />
          </div>
          {view.comparedWith.length > 0 && (
            <p className="cu-fine-left">
              Top 3 average of {joinNames(view.comparedWith)}. Google shows us at most 10 photos per business.
            </p>
          )}
        </section>
      )}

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

function Stat({
  label,
  you,
  them,
  format,
  max,
}: {
  label: string;
  you: number | null;
  them: number | null;
  format: (n: number) => string;
  max?: number;
}) {
  const top = max ?? Math.max(you ?? 0, them ?? 0, 1);
  const behind = you !== null && them !== null && you < them * (max ? 0.97 : 0.9);
  return (
    <div className="cu-stat">
      <p className="cu-stat-label">{label}</p>
      <div className="cu-stat-row">
        <span>You</span>
        <div className="cu-track">
          <i className={behind ? "cu-fill-behind" : "cu-fill-you"} style={{ width: `${((you ?? 0) / top) * 100}%` }} />
        </div>
        <b className={behind ? "t-fix" : undefined}>{you === null ? "–" : format(you)}</b>
      </div>
      <div className="cu-stat-row">
        <span>Top 3 avg</span>
        <div className="cu-track">
          <i className="cu-fill-them" style={{ width: `${((them ?? 0) / top) * 100}%` }} />
        </div>
        <b>{them === null ? "–" : format(them)}</b>
      </div>
    </div>
  );
}

function PhotoStat({ you, them }: { you: string; them: string | null }) {
  const n = (v: string | null) => (v === null ? 0 : v === "10+" ? 10 : Number(v));
  return <Stat label="Photos" you={n(you)} them={them === null ? null : n(them)} format={(v) => (v >= 10 ? "10+" : String(v))} max={10} />;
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
