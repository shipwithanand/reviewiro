/**
 * "New 5★ review at Oak St. Reply ready": a new review, the safe draft, and
 * a big Approve button. Most owners approve from this email and never open
 * the app.
 *
 * The button opens a page that shows the reply with one more big button.
 * The link itself never approves anything, because email scanners open links.
 */

import { BRAND, button, escapeHtml, excerpt, layout, paragraphHtml, stars } from "./html";
import type { RenderedEmail } from "./send";

export interface ApprovalEmailInput {
  /** Who it goes to, e.g. "Priya". Leave empty to say just "Hi". */
  recipientFirstName?: string | null;
  businessName: string;
  locationTitle?: string | null;
  reviewerName?: string | null;
  starRating: number;
  reviewText?: string | null;
  reply: string;
  /** {APP_URL}/approve/{token} */
  approveUrl: string;
  /** The review in the app, for changes. */
  editUrl: string;
  /** Settings page, to turn alerts off. */
  settingsUrl: string;
}

export function renderApprovalEmail(input: ApprovalEmailInput): RenderedEmail {
  const where = input.locationTitle?.trim() ? ` at ${input.locationTitle.trim()}` : "";
  const subject = `New ${input.starRating}★ review${where}. Reply ready`;
  const who = input.reviewerName?.trim() || "Someone";
  const hi = input.recipientFirstName?.trim() ? `Hi ${input.recipientFirstName.trim()},` : "Hi,";
  const review = input.reviewText?.trim() ? excerpt(input.reviewText, 180) : null;

  const body = `
<p style="margin:0 0 16px;">${escapeHtml(hi)} ${escapeHtml(who)} left a review for ${escapeHtml(input.businessName)}. We wrote a safe reply.</p>
<div style="background:${BRAND.bg};border-radius:12px;padding:12px 14px;margin:0 0 16px;">
  <div style="color:${BRAND.gold};font-size:15px;letter-spacing:1px;">${stars(input.starRating)}</div>
  ${review ? `<div style="margin-top:4px;font-size:14px;line-height:21px;">“${escapeHtml(review)}”</div>` : `<div style="margin-top:4px;font-size:14px;color:${BRAND.muted};">Rating only, no words.</div>`}
</div>
<div style="border-left:3px solid ${BRAND.mint};padding:2px 0 2px 12px;margin:0 0 20px;font-size:15px;line-height:23px;">${paragraphHtml(input.reply)}</div>
${button(input.approveUrl, "Approve and post ✓")}
<div style="height:10px;line-height:10px;">&nbsp;</div>
${button(input.editUrl, "Edit in Reviewiro", "secondary")}
<p style="margin:14px 0 0;font-size:13px;line-height:19px;color:${BRAND.muted};">One tap, no sign-in needed. The link works once, for 24 hours.</p>`;

  const text = [
    `${hi} ${who} left a review for ${input.businessName}. We wrote a safe reply.`,
    "",
    `${stars(input.starRating)}${review ? ` “${review}”` : " (rating only)"}`,
    "",
    "Our reply:",
    input.reply,
    "",
    `Approve and post: ${input.approveUrl}`,
    `Edit in Reviewiro: ${input.editUrl}`,
    "",
    "One tap, no sign-in needed. The link works once, for 24 hours.",
    `Turn these emails off: ${input.settingsUrl}`,
  ].join("\n");

  const footer = `You get this because email alerts are on for ${escapeHtml(input.businessName)}. <a href="${escapeHtml(input.settingsUrl)}" style="color:${BRAND.muted};">Change alerts</a>`;

  return { subject, html: layout({ preheader: `${who}: ${review ?? `${input.starRating}★`}`, body, footer }), text };
}
