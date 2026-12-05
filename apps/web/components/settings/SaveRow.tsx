"use client";

import type { SettingsState } from "@/app/(app)/settings/actions";

/** The bottom of each settings card: a Save button, and what happened last time. */
export function SaveRow({
  state,
  pending,
  dirty,
  label = "Save changes",
}: {
  state: SettingsState;
  pending: boolean;
  dirty: boolean;
  label?: string;
}) {
  const showSaved = !dirty && !pending && state.saved;
  return (
    <>
      {state.message && (
        <p className="form-message" role="alert">
          {state.message}
        </p>
      )}
      {!dirty && state.notice && (
        <p className="settings-notice" role="status">
          {state.notice}
        </p>
      )}
      <div className="settings-save">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : label}
        </button>
        <span className="settings-saved" role="status" aria-live="polite">
          {showSaved ? state.saved : ""}
        </span>
      </div>
    </>
  );
}
