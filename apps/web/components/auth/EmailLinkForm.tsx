"use client";

import { type ReactNode, useActionState, useState } from "react";
import { type EmailLinkState, sendSignInLink, sendSignUpLink } from "@/app/(auth)/actions";

function MailIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function Field({
  name,
  label,
  type = "text",
  autoComplete,
  placeholder,
  error,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete: string;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        className="input"
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      {error && (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The email half of sign-in and sign-up. Sends a one-time link; no passwords
 * to forget. `before` (heading, Google button) and `after` are hidden once
 * the link is sent, so "Check your email" stands on its own.
 */
export function EmailLinkForm({
  mode,
  before,
  after,
}: {
  mode: "sign-in" | "sign-up";
  before?: ReactNode;
  after?: ReactNode;
}) {
  const action = mode === "sign-in" ? sendSignInLink : sendSignUpLink;
  const [state, formAction, pending] = useActionState<EmailLinkState, FormData>(action, {});
  const [again, setAgain] = useState(false);

  if (state.sentTo && !again) {
    return (
      <div className="sent" role="status">
        <div className="sent-icon">
          <MailIcon />
        </div>
        <h1>Check your email</h1>
        <p>
          We sent a sign-in link to <strong>{state.sentTo}</strong>. Tap it on any device to continue. It works
          for one hour.
        </p>
        <p>
          Didn&apos;t get it? Check spam, or{" "}
          <button type="button" className="linkish" onClick={() => setAgain(true)}>
            use a different email
          </button>
          .
        </p>
      </div>
    );
  }

  const errors = state.errors ?? {};
  return (
    <>
      {before}
      <form action={(form) => { setAgain(false); formAction(form); }} noValidate>
      {mode === "sign-up" && (
        <div className="field-row">
          <Field name="fullName" label="Your name" autoComplete="name" error={errors.fullName} />
          <Field name="businessName" label="Business name" autoComplete="organization" error={errors.businessName} />
        </div>
      )}
      <div className="field" style={mode === "sign-up" ? { marginTop: 16 } : undefined}>
        <label htmlFor="email">{mode === "sign-up" ? "Work email" : "Email"}</label>
        <input
          id="email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          inputMode="email"
          placeholder="you@yourbusiness.com"
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p className="field-error" id="email-error">
            {errors.email}
          </p>
        )}
      </div>
      {state.message && (
        <p className="form-message" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 20 }} disabled={pending}>
        {pending ? "Sending…" : mode === "sign-up" ? "Email me a sign-up link" : "Email me a sign-in link"}
      </button>
      </form>
      {after}
    </>
  );
}
