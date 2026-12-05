/**
 * Sign-in links carry a "next" page to land on. Only paths inside this site
 * are allowed, so a link can't bounce someone to another website.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/onboarding"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://reviewiro.invalid");
    if (url.origin !== "http://reviewiro.invalid") return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}
