/**
 * Joining the early-access waitlist. The store is the database in the app
 * and an in-memory fake in tests.
 */

import type { WaitlistInput } from "./form";

/** At most this many sign-ups from one address an hour. */
export const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 };

export interface WaitlistStore {
  /** How many sign-ups came from this address since `since`, up to `limit`. */
  countRecent(ipHash: string, since: Date, limit: number): Promise<number>;
  /** Adds the sign-up. Returns false, and changes nothing, if the email is already on the list. */
  add(entry: WaitlistInput & { ipHash: string | null }): Promise<boolean>;
}

export type JoinResult =
  | { ok: true; added: boolean }
  | { ok: false; reason: "rate_limited" };

export async function joinWaitlist(
  store: WaitlistStore,
  input: WaitlistInput,
  options: { ipHash: string | null; now?: Date },
): Promise<JoinResult> {
  const now = options.now ?? new Date();
  if (options.ipHash) {
    const since = new Date(now.getTime() - RATE_LIMIT.windowMs);
    const recent = await store.countRecent(options.ipHash, since, RATE_LIMIT.max);
    if (recent >= RATE_LIMIT.max) return { ok: false, reason: "rate_limited" };
  }
  const added = await store.add({ ...input, ipHash: options.ipHash });
  // A repeat sign-up gets the same friendly answer, so the form never
  // reveals who is already on the list.
  return { ok: true, added };
}
