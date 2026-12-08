/**
 * The check-up shows its steps for a few seconds, even when Google answers
 * faster, so owners can read what's being checked. The clock starts when the
 * owner presses "Check my profile" (or when the page loads, for a shared link)
 * and is shared by the loading screen and the results, so the steps carry on
 * smoothly while the results arrive.
 */

/** Results never show before this long after the owner pressed the button. */
export const MIN_CHECK_MS = 5000;

const KEY = "reviewiro-check-up-start";

/** Called when the owner presses "Check my profile". */
export function markCheckStart(): void {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Private mode: fall back to the page's load time.
  }
}

/** When this check-up started, in ms since 1970. */
export function checkStart(): number {
  try {
    const saved = Number(sessionStorage.getItem(KEY));
    if (saved && Date.now() - saved < 60_000) return saved;
  } catch {
    // ignore
  }
  return performance.timeOrigin;
}
