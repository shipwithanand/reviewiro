"use client";

import { useActionState, useState } from "react";
import type { Industry } from "@reviewiro/core";
import { saveBusinessSettingsAction, type SettingsState } from "@/app/(app)/settings/actions";
import { BUSINESS_TYPES, businessTypeLabel, ruleSummaryFor } from "@/lib/onboarding/options";
import { SaveRow } from "./SaveRow";

export function BusinessSettingsForm({ name, type }: { name: string; type: Industry }) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(saveBusinessSettingsAction, {});
  const [picked, setPicked] = useState<Industry>(type);
  const [saved, setSaved] = useState(type);
  const [dirty, setDirty] = useState(false);
  const errors = state.errors ?? {};
  const changingType = picked !== saved;

  return (
    <form
      action={formAction}
      onChange={() => setDirty(true)}
      onSubmit={() => {
        setDirty(false);
        setSaved(picked);
      }}
      noValidate
    >
      <div className="field">
        <label htmlFor="businessName">Business name</label>
        <input
          id="businessName"
          name="businessName"
          className="input"
          defaultValue={name}
          autoComplete="organization"
          required
          aria-invalid={errors.businessName ? true : undefined}
          aria-describedby={errors.businessName ? "businessName-error" : undefined}
        />
        {errors.businessName && (
          <p className="field-error" id="businessName-error">
            {errors.businessName}
          </p>
        )}
      </div>

      <fieldset className="choices settings-choices">
        <legend className="field-label">Kind of business</legend>
        {BUSINESS_TYPES.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              name="businessType"
              value={option.value}
              checked={picked === option.value}
              onChange={() => setPicked(option.value)}
            />
            <span className="choice-card">
              <strong>{option.label}</strong>
              <span>{option.note}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {errors.businessType && <p className="field-error">{errors.businessType}</p>}

      <p className="field-hint settings-rules">
        Rules: <strong>{ruleSummaryFor(picked).packLabel}</strong>.{" "}
        <a href="/help#rules">What your replies will never say</a>
      </p>
      {changingType && (
        <p className="settings-notice">
          This changes the rules from {businessTypeLabel(saved)} to {businessTypeLabel(picked)}. New drafts follow the new
          rules. Replies already posted stay as they are.
        </p>
      )}

      <SaveRow state={state} pending={pending} dirty={dirty} />
    </form>
  );
}
