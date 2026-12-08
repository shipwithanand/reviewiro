"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import {
  FREE_REPLY_LANGUAGES,
  FREE_REPLY_LENGTHS,
  FREE_REPLY_TONES,
  type FreeReplyLanguage,
  type FreeReplyLength,
  type FreeReplyTone,
} from "@reviewiro/core";
import { draftRepliesAction, findBusinessesAction, loadReviewsAction } from "@/app/(site)/reply-generator/actions";
import type { BusinessOption } from "@/lib/check-up/service";
import type { BusinessReviews, ReviewCard } from "@/lib/reply-generator/service";
import { earlyAccessHref } from "@/lib/site";

type Mode = "find" | "paste";
type Settings = { tone: FreeReplyTone; length: FreeReplyLength; language: FreeReplyLanguage; signOff: string };
type Item = ReviewCard & { reply: string | null; busy: boolean; copied: boolean };

/**
 * The whole tool: find your business (or paste a review), pick a tone, get a
 * reply for each review. Searching and drafting only happen on a button
 * press, because each one costs money.
 */
export function ReplyGenerator({ placesOn, aiOn }: { placesOn: boolean; aiOn: boolean }) {
  const [mode, setMode] = useState<Mode>(placesOn ? "find" : "paste");
  const [settings, setSettings] = useState<Settings>({ tone: "warm", length: "medium", language: "auto", signOff: "" });

  // Find mode
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<BusinessOption[] | null>(null);
  const [business, setBusiness] = useState<BusinessReviews["business"] | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [searching, startSearch] = useTransition();
  const [loading, startLoad] = useTransition();

  // Paste mode
  const [pasteName, setPasteName] = useState("");
  const [pasteReviewer, setPasteReviewer] = useState("");
  const [pasteStars, setPasteStars] = useState(5);
  const [pasteText, setPasteText] = useState("");
  const [pasteItem, setPasteItem] = useState<Item | null>(null);
  const [drafting, startDraft] = useTransition();

  const [message, setMessage] = useState<string | null>(null);

  function find(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setBusiness(null);
    setItems([]);
    startSearch(async () => {
      const state = await findBusinessesAction(query);
      setOptions(state.options ?? null);
      setMessage(state.message ?? null);
      if (state.options?.length === 1) pick(state.options[0]!);
    });
  }

  function pick(option: BusinessOption) {
    setOptions(null);
    setMessage(null);
    startLoad(async () => {
      const state = await loadReviewsAction(option.id);
      if (!state.data) {
        setMessage(state.message ?? "Something went wrong. Please try again.");
        return;
      }
      setBusiness(state.data.business);
      const next = state.data.reviews.map((r) => ({ ...r, reply: null, busy: true, copied: false }));
      setItems(next);
      if (next.length === 0) return;
      await draftFor(state.data.business, next, next.map((_, i) => i));
    });
  }

  /** Drafts the replies for the given review positions, in one call. */
  async function draftFor(biz: BusinessReviews["business"], list: Item[], which: number[]) {
    setItems((cur) => cur.map((it, i) => (which.includes(i) ? { ...it, busy: true } : it)));
    const state = await draftRepliesAction({
      businessName: biz.name,
      businessType: biz.type,
      ...settings,
      reviews: which.map((i) => ({ rating: list[i]!.rating, text: list[i]!.text, reviewerName: list[i]!.reviewerName })),
    });
    setItems((cur) =>
      cur.map((it, i) => {
        const at = which.indexOf(i);
        if (at < 0) return it;
        return { ...it, busy: false, reply: state.replies?.[at] ?? it.reply };
      }),
    );
    if (state.message) setMessage(state.message);
  }

  function rewriteAll() {
    if (!business) return;
    setMessage(null);
    startLoad(() => draftFor(business, items, items.map((_, i) => i)));
  }

  function rewriteOne(index: number) {
    if (!business) return;
    setMessage(null);
    startLoad(() => draftFor(business, items, [index]));
  }

  function draftPasted(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const review: ReviewCard = {
      reviewerName: pasteReviewer.trim() || "Your customer",
      rating: pasteStars,
      text: pasteText.trim(),
      when: null,
      mapsUrl: null,
    };
    setPasteItem({ ...review, reply: pasteItem?.reply ?? null, busy: true, copied: false });
    startDraft(async () => {
      const state = await draftRepliesAction({
        businessName: pasteName.trim() || null,
        ...settings,
        reviews: [{ rating: review.rating, text: review.text, reviewerName: pasteReviewer.trim() || null }],
      });
      setPasteItem({ ...review, reply: state.replies?.[0] ?? null, busy: false, copied: false });
      if (state.message) setMessage(state.message);
    });
  }

  async function copy(text: string, mark: () => void) {
    try {
      await navigator.clipboard.writeText(text);
      mark();
    } catch {
      setMessage("Your browser blocked copying. Select the reply and copy it by hand.");
    }
  }

  const editItem = (i: number, reply: string) => setItems((cur) => cur.map((it, j) => (j === i ? { ...it, reply, copied: false } : it)));
  const markCopied = (i: number) => setItems((cur) => cur.map((it, j) => ({ ...it, copied: j === i })));

  return (
    <div className="rg-tool">
      <div className="card rg-panel">
        <div className="rg-tabs" role="tablist" aria-label="How to start">
          <button role="tab" aria-selected={mode === "find"} className={mode === "find" ? "on" : ""} onClick={() => { setMode("find"); setMessage(null); }}>
            <span aria-hidden="true">⌕</span> Find my business
          </button>
          <button role="tab" aria-selected={mode === "paste"} className={mode === "paste" ? "on" : ""} onClick={() => { setMode("paste"); setMessage(null); }}>
            <span aria-hidden="true">¶</span> Paste a review
          </button>
        </div>

        <div className="rg-panel-body">
          {mode === "find" ? (
            <form onSubmit={find} className="rg-field">
              <label htmlFor="rg-business">Your business on Google</label>
              <div className="rg-search-row">
                <input
                  id="rg-business"
                  className="rg-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Business name and town"
                  autoComplete="organization"
                  maxLength={120}
                  disabled={!placesOn}
                />
                <button className="btn btn-primary" type="submit" disabled={!placesOn || searching || loading || query.trim().length < 2}>
                  {searching ? "Finding…" : "Find reviews"}
                </button>
              </div>
              {!placesOn && <p className="rg-help">Finding businesses is almost ready. Paste a review for now.</p>}
              {options && options.length > 0 && (
                <ul className="rg-options" aria-label="Pick your business">
                  {options.map((o) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => pick(o)}>
                        <strong>{o.name}</strong>
                        <span>{o.address}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          ) : (
            <form onSubmit={draftPasted} className="rg-paste" id="rg-paste-form">
              <div className="rg-paste-row">
                <div className="rg-field">
                  <label htmlFor="rg-name">Your business name</label>
                  <input id="rg-name" className="rg-input" value={pasteName} onChange={(e) => setPasteName(e.target.value)} placeholder="Maple Street Bistro" maxLength={120} />
                </div>
                <div className="rg-field">
                  <label htmlFor="rg-reviewer">Reviewer’s name <span className="rg-opt">optional</span></label>
                  <input id="rg-reviewer" className="rg-input" value={pasteReviewer} onChange={(e) => setPasteReviewer(e.target.value)} placeholder="Jenna M." maxLength={60} />
                </div>
              </div>
              <div className="rg-field">
                <span className="rg-label" id="rg-stars-label">Their rating</span>
                <div className="rg-star-pick" role="radiogroup" aria-labelledby="rg-stars-label">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={pasteStars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} className={n <= pasteStars ? "on" : ""} onClick={() => setPasteStars(n)}>
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="rg-field">
                <label htmlFor="rg-text">The review</label>
                <textarea id="rg-text" className="rg-input rg-textarea" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="Paste the review here. Leave it empty for a rating with no words." maxLength={2000} rows={4} />
              </div>
            </form>
          )}

          <Settings value={settings} onChange={setSettings} />
          {mode === "paste" && (
            <button className="btn btn-primary rg-go" type="submit" form="rg-paste-form" disabled={!aiOn || drafting}>
              {drafting ? "Writing…" : pasteItem?.reply ? "Write it again" : "Write my reply"}
            </button>
          )}
          {!aiOn && <p className="rg-help">The reply writer is almost ready. Check back soon.</p>}
          {message && <p className="rg-error" role="alert">{message}</p>}
        </div>
      </div>

      {mode === "find" && loading && !business && <LoadingBusiness />}

      {mode === "find" && business && (
        <section className="rg-results" aria-label="Your reviews and replies">
          <div className="rg-biz">
            <div className="rg-biz-mark" aria-hidden="true">{business.name.slice(0, 1)}</div>
            <div className="rg-biz-text">
              <h2>{business.name}</h2>
              <p>
                {business.rating != null && (
                  <>
                    <span className="stars">★</span> {business.rating.toFixed(1)}
                    {business.reviewCount != null && ` · ${business.reviewCount.toLocaleString("en-US")} reviews`}
                    {" · "}
                  </>
                )}
                {business.address}
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={rewriteAll} disabled={loading || items.length === 0 || !aiOn}>
              ↻ Rewrite all
            </button>
          </div>
          <p className="rg-google-note">
            <strong>Google shares up to 5 reviews</strong>, the ones it picks as most relevant, which aren’t always the newest.
            Missing one? <button type="button" className="rg-link" onClick={() => setMode("paste")}>Paste it here</button>.
          </p>

          {items.length === 0 ? (
            <div className="card rg-empty">No reviews on Google yet. When the first one comes in, paste it here and we’ll write the reply.</div>
          ) : (
            <ol className="rg-list">
              {items.map((item, i) => (
                <Pair
                  key={i}
                  item={item}
                  onEdit={(t) => editItem(i, t)}
                  onCopy={() => item.reply && copy(item.reply, () => markCopied(i))}
                  onRewrite={() => rewriteOne(i)}
                  disabled={loading || !aiOn}
                />
              ))}
            </ol>
          )}
        </section>
      )}

      {mode === "paste" && pasteItem && (
        <section className="rg-results" aria-label="Your reply">
          <ol className="rg-list">
            <Pair
              item={pasteItem}
              onEdit={(t) => setPasteItem({ ...pasteItem, reply: t, copied: false })}
              onCopy={() => pasteItem.reply && copy(pasteItem.reply, () => setPasteItem({ ...pasteItem, copied: true }))}
              onRewrite={() => draftPasted({ preventDefault() {} } as React.FormEvent)}
              disabled={drafting || !aiOn}
            />
          </ol>
        </section>
      )}

      {(items.some((i) => i.reply) || pasteItem?.reply) && (
        <div className="rg-nudge">
          <p>
            <strong>Tired of copying and pasting?</strong> Reviewiro writes the reply the moment a review comes in. You
            approve it with one tap from your email.
          </p>
          <a className="btn btn-mint btn-sm" href={earlyAccessHref}>Get early access</a>
        </div>
      )}
    </div>
  );
}

function Settings({ value, onChange }: { value: Settings; onChange: (v: Settings) => void }) {
  return (
    <fieldset className="rg-settings">
      <legend className="rg-sr">Reply style</legend>
      <div className="rg-field">
        <span className="rg-label">Tone</span>
        <div className="rg-seg">
          {(Object.keys(FREE_REPLY_TONES) as FreeReplyTone[]).map((t) => (
            <button key={t} type="button" aria-pressed={value.tone === t} className={value.tone === t ? "on" : ""} onClick={() => onChange({ ...value, tone: t })}>
              {FREE_REPLY_TONES[t].label}
            </button>
          ))}
        </div>
      </div>
      <div className="rg-field">
        <span className="rg-label">Length</span>
        <div className="rg-seg">
          {(Object.keys(FREE_REPLY_LENGTHS) as FreeReplyLength[]).map((l) => (
            <button key={l} type="button" aria-pressed={value.length === l} className={value.length === l ? "on" : ""} onClick={() => onChange({ ...value, length: l })}>
              {FREE_REPLY_LENGTHS[l].label}
            </button>
          ))}
        </div>
      </div>
      <div className="rg-field">
        <label className="rg-label" htmlFor="rg-lang">Language</label>
        <select id="rg-lang" className="rg-input rg-select" value={value.language} onChange={(e) => onChange({ ...value, language: e.target.value as FreeReplyLanguage })}>
          {FREE_REPLY_LANGUAGES.map((l) => (
            <option key={l} value={l}>{l === "auto" ? "Same as the review" : l}</option>
          ))}
        </select>
      </div>
      <div className="rg-field">
        <label className="rg-label" htmlFor="rg-sign">Sign as <span className="rg-opt">optional</span></label>
        <input id="rg-sign" className="rg-input" value={value.signOff} onChange={(e) => onChange({ ...value, signOff: e.target.value })} placeholder="Maria, owner" maxLength={60} />
      </div>
    </fieldset>
  );
}

function Pair({ item, onEdit, onCopy, onRewrite, disabled }: { item: Item; onEdit: (t: string) => void; onCopy: () => void; onRewrite: () => void; disabled: boolean }) {
  const unhappy = item.rating <= 3;
  return (
    <li className={`rg-pair${unhappy ? " unhappy" : ""}`}>
      <article className="rg-review">
        <header>
          <span className="rg-avatar" aria-hidden="true">{item.reviewerName.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{item.reviewerName}</strong>
            <span className="rg-meta">
              <span className="stars" aria-label={`${item.rating} out of 5 stars`}>
                {"★".repeat(item.rating)}<span className="rg-star-off">{"★".repeat(5 - item.rating)}</span>
              </span>
              {item.when && <span> · {item.when}</span>}
            </span>
          </div>
          {unhappy && <span className="rg-flag">Handle with care</span>}
        </header>
        <p className={item.text ? "" : "rg-no-words"}>{item.text || "Left a rating with no words."}</p>
      </article>

      <div className={`rg-reply${item.busy ? " busy" : ""}`}>
        <div className="rg-reply-head">
          <span className="rg-reply-tag"><span className="rg-dot" aria-hidden="true" /> Your reply</span>
          {item.busy && <span className="rg-writing">Writing…</span>}
        </div>
        {item.busy && !item.reply ? (
          <div className="rg-skeleton" aria-label="Writing your reply">
            <span /><span /><span />
          </div>
        ) : (
          <AutoTextarea
            value={item.reply ?? ""}
            onChange={onEdit}
            label={`Reply to ${item.reviewerName}`}
          />
        )}
        <div className="rg-reply-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={onCopy} disabled={!item.reply || item.busy}>
            {item.copied ? "✓ Copied" : "Copy reply"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onRewrite} disabled={disabled || item.busy}>
            ↻ Rewrite
          </button>
          {item.mapsUrl && (
            <a className="rg-link rg-post" href={item.mapsUrl} target="_blank" rel="noopener noreferrer">
              Open on Google ↗
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

function LoadingBusiness() {
  return (
    <section className="rg-results" aria-label="Loading your reviews">
      <div className="card rg-loading">
        <span className="rg-spinner" aria-hidden="true" />
        <div>
          <strong>Reading your reviews on Google…</strong>
          <p className="muted">Then we write a reply for each one. This takes about 15 seconds.</p>
        </div>
      </div>
    </section>
  );
}

/** A reply box that grows to fit its text, so the whole reply is always in view. */
function AutoTextarea({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + 4}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return (
    <textarea
      ref={ref}
      className="rg-reply-text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={3}
      aria-label={label}
      placeholder="We couldn’t write this one. Press Rewrite to try again."
    />
  );
}
