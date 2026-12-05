/**
 * When the "Get early access" corner card may appear on the marketing site.
 * Kept gentle on purpose: once per visitor, never on the early-access page,
 * and not again for 30 days after someone closes it (or ever, once they join).
 */

export const POPUP_DELAY_MS = 15_000;
export const POPUP_STORAGE_KEY = "reviewiro:early-access-card";
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;

/** Pages that already show the form, so the card would only get in the way. */
const SKIP_PATHS = ["/early-access"];

/** What we remember in localStorage: when they closed it, or that they joined. */
export type PopupMemory = { closedAt?: number; joined?: boolean };

export function readPopupMemory(raw: string | null): PopupMemory {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as PopupMemory;
    return typeof value === "object" && value !== null ? value : {};
  } catch {
    return {};
  }
}

export function shouldShowPopup(pathname: string, memory: PopupMemory, now: number): boolean {
  if (SKIP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  if (memory.joined) return false;
  if (memory.closedAt && now - memory.closedAt < SNOOZE_MS) return false;
  return true;
}
