import { beforeEach, describe, expect, it } from "vitest";
import type { WaitlistInput } from "./form";
import { joinWaitlist, RATE_LIMIT, type WaitlistStore } from "./service";

class FakeStore implements WaitlistStore {
  rows: (WaitlistInput & { ipHash: string | null; at: Date })[] = [];
  now = new Date("2026-12-05T12:00:00Z");

  async countRecent(ipHash: string, since: Date, limit: number) {
    return Math.min(limit, this.rows.filter((r) => r.ipHash === ipHash && r.at >= since).length);
  }
  async add(entry: WaitlistInput & { ipHash: string | null }) {
    if (this.rows.some((r) => r.email === entry.email)) return false;
    this.rows.push({ ...entry, at: this.now });
    return true;
  }
}

const entry = (email: string): WaitlistInput => ({ email, businessName: null, businessType: null, source: "home" });

let store: FakeStore;
beforeEach(() => {
  store = new FakeStore();
});

describe("joining the waitlist", () => {
  it("saves a new sign-up", async () => {
    expect(await joinWaitlist(store, entry("a@b.test"), { ipHash: "ip1", now: store.now })).toEqual({ ok: true, added: true });
    expect(store.rows).toHaveLength(1);
  });

  it("answers a repeat sign-up the same way, without saving it twice", async () => {
    await joinWaitlist(store, entry("a@b.test"), { ipHash: "ip1", now: store.now });
    expect(await joinWaitlist(store, entry("a@b.test"), { ipHash: "ip2", now: store.now })).toEqual({ ok: true, added: false });
    expect(store.rows).toHaveLength(1);
  });

  it(`stops a flood: at most ${RATE_LIMIT.max} sign-ups an hour from one address`, async () => {
    for (let i = 0; i < RATE_LIMIT.max; i++) {
      expect(await joinWaitlist(store, entry(`p${i}@b.test`), { ipHash: "ip1", now: store.now })).toMatchObject({ ok: true });
    }
    expect(await joinWaitlist(store, entry("late@b.test"), { ipHash: "ip1", now: store.now })).toEqual({
      ok: false,
      reason: "rate_limited",
    });
    expect(store.rows.map((r) => r.email)).not.toContain("late@b.test");

    // Someone else is unaffected, and the first address is welcome again an hour later.
    expect(await joinWaitlist(store, entry("other@b.test"), { ipHash: "ip2", now: store.now })).toMatchObject({ ok: true });
    const later = new Date(store.now.getTime() + RATE_LIMIT.windowMs + 1000);
    expect(await joinWaitlist(store, entry("late@b.test"), { ipHash: "ip1", now: later })).toMatchObject({ ok: true });
  });

  it("still works when the address is unknown", async () => {
    expect(await joinWaitlist(store, entry("a@b.test"), { ipHash: null })).toEqual({ ok: true, added: true });
  });
});
