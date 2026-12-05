import { INDUSTRIES } from "@reviewiro/core";
import { escapeHtml, type EmailMessage } from "@reviewiro/email";
import type { WaitlistInput } from "./form";

/** The short "someone joined" note to the team. */
export function waitlistNotice(to: string, entry: WaitlistInput): EmailMessage {
  const type = entry.businessType ? INDUSTRIES[entry.businessType].label : "Not given";
  const lines = [
    ["Email", entry.email],
    ["Business", entry.businessName ?? "Not given"],
    ["Type", type],
    ["Signed up on", entry.source === "home" ? "Home page" : "Early access page"],
  ] as const;
  return {
    to,
    tag: "waitlist",
    subject: `New early-access sign-up: ${entry.businessName ?? entry.email}`,
    text: lines.map(([k, v]) => `${k}: ${v}`).join("\n"),
    html: `<p>Someone joined the Reviewiro waitlist.</p><table>${lines
      .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#5b6662">${k}</td><td>${escapeHtml(v)}</td></tr>`)
      .join("")}</table>`,
  };
}
