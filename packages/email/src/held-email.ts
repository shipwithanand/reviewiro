/**
 * "1 reply needs a small change": Google didn't publish a reply. Shows why,
 * in plain words, and a suggested fix with one button.
 */

import { BRAND, button, escapeHtml, layout, paragraphHtml } from "./html";
import type { RenderedEmail } from "./send";

export interface HeldEmailInput {
  recipientFirstName?: string | null;
  businessName: string;
  reviewerName?: string | null;
  /** Plain words, e.g. "It mentioned a discount, which Google treats as an ad." */
  reason: string;
  suggestedFix: string;
  /** Opens the review under Needs a fix. */
  fixUrl: string;
  settingsUrl: string;
}

export function renderHeldEmail(input: HeldEmailInput): RenderedEmail {
  const who = input.reviewerName?.trim() || "a reviewer";
  const hi = input.recipientFirstName?.trim() ? `Hi ${input.recipientFirstName.trim()},` : "Hi,";
  const subject = "1 reply needs a small change";

  const body = `
<p style="margin:0 0 16px;">${escapeHtml(hi)} Google didn't publish your reply to <strong>${escapeHtml(who)}</strong>. ${escapeHtml(input.reason)}</p>
<div style="background:${BRAND.tint};border:1px solid ${BRAND.tintBorder};border-radius:12px;padding:12px 14px;margin:0 0 20px;">
  <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND.teal};">Suggested fix</div>
  <div style="margin-top:4px;font-size:15px;line-height:23px;">${paragraphHtml(input.suggestedFix)}</div>
</div>
${button(input.fixUrl, "Review the fix")}`;

  const text = [
    `${hi} Google didn't publish your reply to ${who}. ${input.reason}`,
    "",
    "Suggested fix:",
    input.suggestedFix,
    "",
    `Review the fix: ${input.fixUrl}`,
    `Change alerts: ${input.settingsUrl}`,
  ].join("\n");

  const footer = `About ${escapeHtml(input.businessName)} on Google. <a href="${escapeHtml(input.settingsUrl)}" style="color:${BRAND.muted};">Change alerts</a>`;
  return { subject, html: layout({ preheader: "Google didn't publish one reply. A fix is ready.", body, footer }), text };
}
