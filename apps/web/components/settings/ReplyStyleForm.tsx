"use client";

import { useActionState, useState } from "react";
import type { Industry, ReplyTone } from "@reviewiro/core";
import { saveReplyStyleAction, type SettingsState } from "@/app/(app)/settings/actions";
import { PreviewCard, type RepliesDefaults } from "@/components/onboarding/RepliesForm";
import { TONES } from "@/lib/onboarding/options";
import { buildPreview } from "@/lib/onboarding/preview";
import { SaveRow } from "./SaveRow";

export function ReplyStyleForm({
  industry,
  defaults,
}: {
  industry: Industry;
  defaults: Omit<RepliesDefaults, "emailAlerts">;
}) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(saveReplyStyleAction, {});
  const [tone, setTone] = useState<ReplyTone>(defaults.tone);
  const [signOff, setSignOff] = useState(defaults.signOff);
  const [phone, setPhone] = useState(defaults.phone);
  const [inviteCall, setInviteCall] = useState(defaults.inviteCall);
  const [dirty, setDirty] = useState(false);
  const errors = state.errors ?? {};
  const preview = buildPreview({ industry, tone, signOff, phone, inviteCall });

  return (
    <div className="settings-split">
      <form action={formAction} onChange={() => setDirty(true)} onSubmit={() => setDirty(false)} noValidate>
        <fieldset className="choices settings-tones" aria-label="Tone">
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

        <div className="field" style={{ marginTop: 20 }}>
          <span className="field-label">For unhappy reviews (1–3★)</span>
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

        <SaveRow state={state} pending={pending} dirty={dirty} />
      </form>

      <aside className="settings-preview" aria-live="polite" aria-label="Live preview">
        <p className="ob-section-label">Live preview</p>
        <PreviewCard pair={preview.happy} />
        <div style={{ marginTop: 16 }}>
          <PreviewCard pair={preview.unhappy} />
        </div>
      </aside>
    </div>
  );
}
