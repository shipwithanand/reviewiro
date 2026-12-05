"use client";

import { useActionState, useState } from "react";
import type { Industry } from "@reviewiro/core";
import { saveBusinessAction, type StepState } from "@/app/onboarding/actions";
import { BUSINESS_TYPES, ruleSummaryFor } from "@/lib/onboarding/options";
import { RulePanel } from "./RulePanel";

export function BusinessForm({
  defaultName,
  defaultType,
}: {
  defaultName: string;
  defaultType: Industry | null;
}) {
  const [state, formAction, pending] = useActionState<StepState, FormData>(saveBusinessAction, {});
  const [picked, setPicked] = useState<Industry | null>(defaultType);
  const errors = state.errors ?? {};

  return (
    <div className="ob-grid">
      <form action={formAction} noValidate>
        <h1>Tell us about your business</h1>
        <p className="lead">The kind of business sets the rules your replies follow. Pick one to see its rules.</p>

        <div className="ob-body">
          <div className="field">
            <label htmlFor="businessName">Business name</label>
            <input
              id="businessName"
              name="businessName"
              className="input"
              defaultValue={defaultName}
              autoComplete="organization"
              placeholder="Maple Grove Dental"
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

          <fieldset className="choices" style={{ marginTop: 24 }} aria-describedby={errors.businessType ? "type-error" : undefined}>
            <legend className="field-label" style={{ marginBottom: 8, gridColumn: "1 / -1", padding: 0 }}>
              What kind of business are you?
            </legend>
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
          {errors.businessType && !picked && (
            <p className="field-error" id="type-error" style={{ marginTop: 8 }}>
              {errors.businessType}
            </p>
          )}
          {state.message && (
            <p className="form-message" role="alert">
              {state.message}
            </p>
          )}
        </div>

        <div className="ob-actions">
          <span />
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Continue →"}
          </button>
        </div>
      </form>

      <RulePanel industry={picked} summary={picked ? ruleSummaryFor(picked) : null} />
    </div>
  );
}
