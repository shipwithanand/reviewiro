/**
 * Cleans a page address before it goes to Vercel Web Analytics.
 *
 * - Approval links carry a secret token in the path (/approve/<token>).
 *   Anyone holding that token could approve a reply, so it must never leave
 *   the browser. We replace it with a fixed placeholder.
 * - Query strings and #fragments can hold sign-in codes and email addresses,
 *   so we drop them. Page counts by path are all we need.
 */
export function cleanAnalyticsUrl(url: string): string {
  const parsed = new URL(url);
  parsed.search = "";
  parsed.hash = "";
  parsed.pathname = parsed.pathname.replace(/^\/approve\/[^/]+/, "/approve/[token]");
  return parsed.toString();
}
