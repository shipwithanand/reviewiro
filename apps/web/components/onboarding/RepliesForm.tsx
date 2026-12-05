"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { INDUSTRIES, type Industry, type ReplyTone } from "@reviewiro/core";
import { saveRepliesAction, type StepState } from "@/app/onboarding/actions";
import { businessTypeLabel, TONES, toneLabel } from "@/lib/onboarding/options";
import { buildPreview, type PreviewPair } from "@/lib/onboarding/preview";
import { ONBOARDING_PATHS } from "@/lib/onboarding/steps";

export interface RepliesDefaults {
  tone: ReplyTone;
  signOff: string;
  phone: string;
  inviteCall: boolean;
  emailAlerts: boolean;
}

function Stars({ count }: { count: number }) {
  return (
    <span className="stars" aria-label={`${count} out of 5 stars`}>
      {"★".repeat(count)}
      <span style={{ color: "var(--line)" }}>{"★".repeat(5 - count)}</span>
    </span>
  );
}

export function PreviewCard({ pair }: { pair: PreviewPair }) {
  return (
    <div>
      <div className="preview-review">
        <div className="who">
          {pair.review.name} <Stars count={pair.review.stars} />
        </div>
        “{pair.review.text}”
      </div>
      <p className="preview-reply">{pair.reply}</p>
      <p className="preview-safe">✓ {pair.safeNote}</p>
    </div>
  );
}

export function RepliesForm({
  industry,
  email,
  defaults,
}: {
  industry: Industry;
  email: string;
  defaults: RepliesDefaults;
}) {
  const [state, formAction, pending] = useActionState<StepState, FormData>(saveRepliesAction, {});
  const [tone, setTone] = useState<ReplyTone>(defaults.tone);
  const [signOff, setSignOff] = useState(defaults.signOff);
  const [phone, setPhone] = useState(defaults.phone);
  const [inviteCall, setInviteCall] = useState(defaults.inviteCall);
  const errors = state.errors ?? {};
  const strict = INDUSTRIES[industry].pack === "strict";
  const preview = buildPreview({ industry, tone, signOff, phone, inviteCall });
  const typeLabel = businessTypeLabel(industry);

  return (
    <div className="ob-grid">
      <form action={formAction} noValidate>
        <h1>How should your replies sound?</h1>
        <p className="lead">
          {strict
            ? `Your ${typeLabel.toLowerCase()} privacy rules always apply, whatever tone you choose.`
            : "Your rules always apply, whatever tone you choose."}
        </p>

        <div className="ob-body">
          <fieldset className="choices" aria-label="Tone">
            {TONES.map((option) => (
              <label key={option.value} className="choice choice-radio">
                <input
                  type="radio"
                  name="tone"
                  value={option.value}
                  checked={tone === option.value}
                  onChange={() => setTone(option.value)}
                />
                <span className="choice-card">
                  <strong>{option.label}</strong>
                  <span>{option.note}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {errors.tone && <p className="field-error">{errors.tone}</p>}

          <div className="field" style={{ marginTop: 20 }}>
            <label htmlFor="signOff">Sign replies as</label>
            <input
              id="signOff"
              name="signOff"
              className="input"
              value={signOff}
              onChange={(event) => setSignOff(event.target.value)}
              placeholder="The Maple Grove Dental team"
              maxLength={80}
              aria-invalid={errors.signOff ? true : undefined}
              aria-describedby="signOff-hint"
            />
            {errors.signOff ? (
              <p className="field-error" id="signOff-hint">
                {errors.signOff}
              </p>
            ) : (
              <p className="field-hint" id="signOff-hint">
                Goes on its own line at the end of every reply. Leave it empty for none.
              </p>
            )}
          </div>

          <div className="box">
            <p className="ob-section-label">For unhappy reviews (1–3★)</p>
            <div className="check-row">
              <input
                type="checkbox"
                id="inviteCall"
                name="inviteCall"
                checked={inviteCall}
                onChange={(event) => setInviteCall(event.target.checked)}
              />
              <label htmlFor="inviteCall">Invite them to call privately:</label>
              <input
                name="phone"
                className="input"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                aria-label="Phone number for unhappy reviewers"
                placeholder="(555) 014-2290"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={errors.phone ? true : undefined}
              />
            </div>
            {errors.phone ? (
              <p className="field-error">{errors.phone}</p>
            ) : (
              <p className="field-hint">The only phone number a reply will ever include.</p>
            )}
          </div>

          <div className="box">
            <p className="ob-section-label">Send me new reviews by</p>
            <div className="check-row">
              <input type="checkbox" id="emailAlerts" name="emailAlerts" defaultChecked={defaults.emailAlerts} />
              <label htmlFor="emailAlerts">Email · {email}</label>
            </div>
            <div className="check-row disabled">
              <input type="checkbox" disabled aria-label="Text message (coming later)" />
              <span>Text message</span>
              <span className="soon">Coming later</span>
            </div>
            <p className="field-hint">Each alert has the review, a safe draft, and an Approve button.</p>
          </div>

          {state.message && (
            <p className="form-message" role="alert">
              {state.message}
            </p>
          )}
        </div>

        <div className="ob-actions">
          <Link href={ONBOARDING_PATHS.business} className="btn btn-ghost">
            ← Back
          </Link>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Finish setup →"}
          </button>
        </div>
      </form>

      <aside className="panel" aria-live="polite" aria-label="Live preview">
        <div className="preview-head">
          <h2>Live preview</h2>
          <span className="tag tag-safe">
            {typeLabel} · {toneLabel(tone).split(" ")[0]}
          </span>
        </div>
        <PreviewCard pair={preview.happy} />
        <div style={{ marginTop: 16 }}>
          <PreviewCard pair={preview.unhappy} />
        </div>
      </aside>
    </div>
  );
}
