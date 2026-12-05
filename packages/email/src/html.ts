/** Tiny helpers for writing email HTML by hand. Email clients need inline styles and tables. */

export const BRAND = {
  forest: "#12302B",
  mint: "#5FD3B4",
  teal: "#1F7A60",
  bg: "#F7F6F3",
  ink: "#1B2421",
  muted: "#5B6661",
  line: "#E7E3DC",
  tint: "#EAF7F2",
  tintBorder: "#C9EBDD",
  gold: "#C08A1E",
  font: "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
} as const;

/** Escapes text for HTML. Every value from a review or a person goes through this. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escaped, with line breaks kept. */
export function paragraphHtml(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}

export function stars(rating: number): string {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

/** Cuts long text at a word boundary and adds an ellipsis. */
export function excerpt(value: string, max = 160): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")}…`;
}

export function button(href: string, label: string, kind: "primary" | "secondary" = "primary"): string {
  const style =
    kind === "primary"
      ? `background:${BRAND.forest};color:#ffffff;border:1px solid ${BRAND.forest};`
      : `background:#ffffff;color:${BRAND.ink};border:1px solid ${BRAND.line};`;
  return `<a href="${escapeHtml(href)}" style="${style}display:block;text-align:center;text-decoration:none;font-weight:700;font-size:16px;line-height:22px;padding:15px 20px;border-radius:12px;">${escapeHtml(label)}</a>`;
}

/** The outer frame every Reviewiro email shares: logo, a white card, a short footer. */
export function layout(options: { preheader: string; body: string; footer: string }): string {
  const logo = `<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:28px;height:28px;background:${BRAND.forest};border-radius:7px;text-align:center;vertical-align:middle;color:#ffffff;font-weight:800;font-size:16px;line-height:28px;font-family:${BRAND.font};">R<span style="color:${BRAND.mint};">.</span></td>
<td style="padding-left:8px;font-family:${BRAND.font};font-weight:700;font-size:17px;color:${BRAND.ink};">reviewiro</td>
</tr></table>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Reviewiro</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(options.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid ${BRAND.line};border-radius:16px;">
<tr><td style="padding:24px 24px 4px;">${logo}</td></tr>
<tr><td style="padding:16px 24px 24px;font-family:${BRAND.font};color:${BRAND.ink};font-size:15px;line-height:23px;">
${options.body}
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:16px 24px;font-family:${BRAND.font};color:${BRAND.muted};font-size:12px;line-height:18px;text-align:center;">${options.footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
