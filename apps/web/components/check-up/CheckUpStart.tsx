"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { findBusinessesAction } from "@/app/(site)/check-up/actions";
import type { BusinessOption } from "@/lib/check-up/service";

const CHECKS = [
  "Main category",
  "Hours and holiday hours",
  "Number of reviews",
  "Star rating",
  "Recent reviews",
  "Phone and open status",
  "Photos",
  "Your website matches",
];

/**
 * Step 1: find your business. Step 2: say what customers search for.
 * Searching only happens when the owner presses the button, because every
 * search costs money.
 */
export function CheckUpStart({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<BusinessOption[] | null>(null);
  const [picked, setPicked] = useState<BusinessOption | null>(null);
  const [phrase, setPhrase] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [phraseError, setPhraseError] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [going, startGo] = useTransition();

  function find(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    startSearch(async () => {
      const state = await findBusinessesAction(query);
      setOptions(state.options ?? null);
      setMessage(state.message ?? null);
      if (state.options?.length === 1) choose(state.options[0]!);
    });
  }

  function choose(option: BusinessOption) {
    setPicked(option);
    if (!phrase && option.typeLabel) setPhrase(option.typeLabel.toLowerCase());
  }

  function go(event: React.FormEvent) {
    event.preventDefault();
    const text = phrase.replace(/\s+/g, " ").trim();
    if (!picked) return;
    if (text.length < 2) {
      setPhraseError("Type what a new customer would search for, like “plumber” or “brunch”.");
      return;
    }
    setPhraseError(null);
    startGo(() => router.push(`/check-up?place=${encodeURIComponent(picked.id)}&q=${encodeURIComponent(text)}`));
  }

  const suggestions = picked?.typeLabel ? suggestFor(picked.typeLabel) : [];

  return (
    <div className="container cu-start">
      <div>
        <p className="label cu-kicker">Free · About 30 seconds · No sign-up</p>
        <h1 className="cu-title">How does your Google profile look to new customers?</h1>
        <p className="cu-lede">
          We check your public Google profile, compare it with the businesses that show up when people search, and tell
          you what to fix first, in plain words.
        </p>

        <div className="card cu-form-card">
          {!enabled && (
            <p className="cu-note-box" role="status">
              The check-up is almost ready. Leave your email on the <a href="/early-access">early access</a> page and
              we’ll tell you when it’s on.
            </p>
          )}

          <form onSubmit={find} className="cu-field">
            <label htmlFor="cu-business">Your business</label>
            <div className="cu-search-row">
              <input
                id="cu-business"
                className="cu-input"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPicked(null);
                }}
                placeholder="Business name and town"
                autoComplete="organization"
                maxLength={120}
                disabled={!enabled}
              />
              <button className="btn btn-ghost" type="submit" disabled={!enabled || searching || query.trim().length < 2}>
                {searching ? "Finding…" : "Find"}
              </button>
            </div>
            {message && (
              <p className="cu-error" role="alert">
                {message}
              </p>
            )}
          </form>

          {options && options.length > 0 && !picked && (
            <ul className="cu-options" aria-label="Pick your business">
              {options.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => choose(o)}>
                    <strong>{o.name}</strong>
                    <span>{o.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {picked && (
            <form onSubmit={go}>
              <div className="cu-picked">
                <div>
                  <strong>{picked.name}</strong>
                  <span>{picked.address}</span>
                </div>
                <button type="button" className="cu-link" onClick={() => setPicked(null)}>
                  Change
                </button>
              </div>

              <div className="cu-field">
                <label htmlFor="cu-phrase">What would a new customer search for?</label>
                <input
                  id="cu-phrase"
                  className="cu-input"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  placeholder="e.g. plumber, brunch, hair salon"
                  maxLength={60}
                  aria-invalid={phraseError ? true : undefined}
                  aria-describedby="cu-phrase-help"
                />
                {suggestions.length > 0 && (
                  <div className="cu-chips">
                    {suggestions.map((s) => (
                      <button key={s} type="button" className={`cu-chip${s === phrase ? " on" : ""}`} onClick={() => setPhrase(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                <p className="cu-help" id="cu-phrase-help">
                  {phraseError ?? "We compare you with the top 3 businesses for this search near you."}
                </p>
              </div>

              <button className="btn btn-primary cu-go" type="submit" disabled={going}>
                {going ? "Starting…" : "Check my profile"}
              </button>
            </form>
          )}
        </div>
        <p className="cu-fine">Uses public Google data only. Nothing to connect, and we don’t keep your business details.</p>
      </div>

      <aside className="cu-aside">
        <p className="cu-tag">What you’ll get · sample</p>
        <div className="card cu-sample">
          <p className="cu-small muted">Maple Street Bistro</p>
          <p className="cu-sample-title">Good foundation. 2 things to fix first.</p>
          <GradeBar counts={{ fix: 2, worth: 3, good: 3 }} />
          <p className="cu-sample-legend">
            <span className="t-fix">2 fix first</span>
            <span className="t-worth">3 worth fixing</span>
            <span className="t-good">3 look good</span>
          </p>
          <p className="cu-soft">
            Next to the top 3 for “brunch” near you: <strong>fewer reviews</strong>, same rating.
          </p>
        </div>
        <div className="card cu-what">
          <h2>What we check</h2>
          <ul>
            {CHECKS.map((c) => (
              <li key={c}>
                <span className="check">✓</span> {c}
              </li>
            ))}
          </ul>
          <p className="cu-safe-box">
            <strong>Plus: Reply check.</strong> Paste a reply you’ve posted and we’ll flag anything that could get it held
            by Google or put off new customers.
          </p>
        </div>
      </aside>
    </div>
  );
}

/** A couple of ready-made searches from the business's Google category. */
function suggestFor(typeLabel: string): string[] {
  const base = typeLabel.toLowerCase();
  return [base, `${base} near me`];
}

export function GradeBar({ counts }: { counts: { fix: number; worth: number; good: number } }) {
  const blocks = [
    ...Array.from({ length: counts.fix }, () => "fix"),
    ...Array.from({ length: counts.worth }, () => "worth"),
    ...Array.from({ length: counts.good }, () => "good"),
  ];
  return (
    <div className="cu-bar" aria-hidden="true">
      {blocks.map((kind, i) => (
        <span key={i} className={`cu-bar-${kind}`} />
      ))}
    </div>
  );
}
