"use client";

import { useActionState, useEffect } from "react";
import { INDUSTRIES } from "@reviewiro/core";
import { joinWaitlistAction, type WaitlistState } from "@/app/(site)/early-access/actions";
import { HONEYPOT_FIELD, type WaitlistSource } from "@/lib/waitlist/constants";
import "./waitlist.css";

function CheckIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The early-access sign-up. Works without JavaScript too (a plain form post
 * to the server action). `tone="dark"` is for the green call-to-action box.
 */
export function WaitlistForm({
  source,
  tone = "light",
  compact = false,
  onJoined,
  placeId,
  recheckOption = false,
  sendCheckUp = false,
}: {
  source: WaitlistSource;
  tone?: "light" | "dark";
  /** Email only: hides the optional business fields (used by the corner card). */
  compact?: boolean;
  onJoined?: () => void;
  /** From the free check-up: the business checked, so a re-check link can be sent later. */
  placeId?: string;
  /** Shows "Also email me a link to re-check my profile in 30 days". Needs placeId. */
  recheckOption?: boolean;
  /** Check-ups were full: always ask for a check-up link later (no checkbox). Needs placeId. */
  sendCheckUp?: boolean;
}) {
  const [state, formAction, pending] = useActionState<WaitlistState, FormData>(joinWaitlistAction, {});
  useEffect(() => {
    if (state.joined) onJoined?.();
  }, [state.joined, onJoined]);
  const id = (name: string) => `${source}-${name}`;
  const errors = state.errors ?? {};
  const values = state.values;

  if (state.joined) {
    return (
      <div className={`waitlist waitlist-${tone} waitlist-done`} role="status">
        <span className="waitlist-check">
          <CheckIcon />
        </span>
        <div>
          <p className="waitlist-done-title">You’re on the list.</p>
          <p>We’ll email you as soon as your spot opens. No spam, just that.</p>
        </div>
      </div>
    );
  }

  return (
    <form className={`waitlist waitlist-${tone}`} action={formAction} noValidate>
      <input type="hidden" name="source" value={source} />
      {placeId && <input type="hidden" name="placeId" value={placeId} />}
      {placeId && sendCheckUp && <input type="hidden" name="recheck" value="yes" />}
      {/* Bots fill in every field. People never see this one. */}
      <div className="waitlist-hp" aria-hidden="true">
        <label htmlFor={id(HONEYPOT_FIELD)}>Leave this empty</label>
        <input id={id(HONEYPOT_FIELD)} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="waitlist-field">
        <label htmlFor={id("email")}>Email</label>
        <input
          id={id("email")}
          name="email"
          type="email"
          className="waitlist-input"
          autoComplete="email"
          inputMode="email"
          placeholder="you@yourbusiness.com"
          defaultValue={values?.email}
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? id("email-error") : undefined}
        />
        {errors.email && (
          <p className="waitlist-error" id={id("email-error")}>
            {errors.email}
          </p>
        )}
      </div>

      {!compact && (
      <div className="waitlist-row">
        <div className="waitlist-field">
          <label htmlFor={id("businessName")}>
            Business name <span className="waitlist-optional">optional</span>
          </label>
          <input
            id={id("businessName")}
            name="businessName"
            type="text"
            className="waitlist-input"
            autoComplete="organization"
            placeholder="Maple Grove Dental"
            maxLength={120}
            defaultValue={values?.businessName}
            aria-invalid={errors.businessName ? true : undefined}
            aria-describedby={errors.businessName ? id("businessName-error") : undefined}
          />
          {errors.businessName && (
            <p className="waitlist-error" id={id("businessName-error")}>
              {errors.businessName}
            </p>
          )}
        </div>
        <div className="waitlist-field">
          <label htmlFor={id("businessType")}>
            Type of business <span className="waitlist-optional">optional</span>
          </label>
          <select
            id={id("businessType")}
            name="businessType"
            className="waitlist-input"
            key={values?.businessType ?? ""}
            defaultValue={values?.businessType ?? ""}
            aria-invalid={errors.businessType ? true : undefined}
            aria-describedby={errors.businessType ? id("businessType-error") : undefined}
          >
            <option value="">Choose one</option>
            {Object.entries(INDUSTRIES).map(([key, industry]) => (
              <option key={key} value={key}>
                {industry.label}
              </option>
            ))}
          </select>
          {errors.businessType && (
            <p className="waitlist-error" id={id("businessType-error")}>
              {errors.businessType}
            </p>
          )}
        </div>
      </div>
      )}

      {placeId && recheckOption && (
        <label className="waitlist-check-row" htmlFor={id("recheck")}>
          <input id={id("recheck")} name="recheck" type="checkbox" value="yes" defaultChecked />
          <span>Also email me a link to check my profile again in 30 days</span>
        </label>
      )}

      {state.message && (
        <p className="waitlist-message" role="alert">
          {state.message}
        </p>
      )}

      <button type="submit" className={`btn ${tone === "dark" ? "btn-mint" : "btn-primary"} waitlist-submit`} disabled={pending}>
        {pending ? "Saving your spot…" : sendCheckUp ? "Send me my check-up" : "Get early access"}
      </button>
      <p className="waitlist-fine">
        We’ll only use your email to tell you when Reviewiro is ready for you. See our{" "}
        <a href="/privacy">privacy policy</a>.
      </p>
    </form>
  );
}
