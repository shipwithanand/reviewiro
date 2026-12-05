"use client";

import { useActionState, useState } from "react";
import { saveAlertsAction, type SettingsState } from "@/app/(app)/settings/actions";
import { SaveRow } from "./SaveRow";

export function AlertsForm({ email, emailAlerts }: { email: string; emailAlerts: boolean }) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(saveAlertsAction, {});
  const [dirty, setDirty] = useState(false);
  return (
    <form action={formAction} onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <div className="check-row">
        <input type="checkbox" id="emailAlerts" name="emailAlerts" defaultChecked={emailAlerts} />
        <label htmlFor="emailAlerts">Email · {email}</label>
      </div>
      <div className="check-row disabled">
        <input type="checkbox" disabled aria-label="Text message (coming later)" />
        <span>Text message</span>
        <span className="soon">Coming later</span>
      </div>
      <p className="field-hint">Each email has the review, a safe draft, and an Approve button.</p>
      <SaveRow state={state} pending={pending} dirty={dirty} />
    </form>
  );
}
