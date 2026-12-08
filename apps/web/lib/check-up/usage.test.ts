import { describe, expect, it } from "vitest";
import { LIMITS, memoryUsageStore, monthStart, takeUsage } from "./usage";

describe("takeUsage", () => {
  it("lets a visitor run a few check-ups an hour, then stops them", async () => {
    const store = memoryUsageStore();
    for (let i = 0; i < LIMITS.check.perVisitorPerHour; i++) {
      expect(await takeUsage(store, "check", "ip-a")).toEqual({ ok: true });
    }
    expect(await takeUsage(store, "check", "ip-a")).toEqual({ ok: false, reason: "visitor" });
    expect(await takeUsage(store, "check", "ip-b")).toEqual({ ok: true });
  });

  it("stops everyone once the site's daily cap is reached", async () => {
    const store = memoryUsageStore();
    expect(await takeUsage(store, "check", "ip-a", { sitePerDay: 2 })).toEqual({ ok: true });
    expect(await takeUsage(store, "check", "ip-b", { sitePerDay: 2 })).toEqual({ ok: true });
    expect(await takeUsage(store, "check", "ip-c", { sitePerDay: 2 })).toEqual({ ok: false, reason: "site" });
  });

  it("counts lookups and check-ups separately", async () => {
    const store = memoryUsageStore();
    await takeUsage(store, "lookup", "ip-a", { sitePerDay: 1 });
    expect(await takeUsage(store, "check", "ip-a", { sitePerDay: 1 })).toEqual({ ok: true });
  });

  it("stops everyone once the month's cap is reached, and starts again next month", async () => {
    const store = memoryUsageStore();
    const limits = { sitePerDay: 100, sitePerMonth: 2 };
    expect(await takeUsage(store, "check", "ip-a", limits)).toEqual({ ok: true });
    expect(await takeUsage(store, "check", "ip-b", limits)).toEqual({ ok: true });
    expect(await takeUsage(store, "check", "ip-c", limits)).toEqual({ ok: false, reason: "month" });
    for (const row of store.rows) row.at = new Date(Date.UTC(2020, 0, 15));
    expect(await takeUsage(store, "check", "ip-c", limits)).toEqual({ ok: true });
  });

  it("keeps the defaults under Google's free monthly calls", () => {
    // 1,000 free Enterprise calls a month (details and nearby search), 5,000 free Pro lookups.
    expect(LIMITS.check.sitePerMonth).toBeLessThan(1000);
    expect(LIMITS.check.sitePerDay * 31).toBeLessThan(1000);
    expect(LIMITS.lookup.sitePerMonth).toBeLessThan(5000);
    expect(LIMITS.lookup.sitePerDay * 31).toBeLessThan(5000);
  });

  it("monthStart is the 1st of this month, UTC", () => {
    expect(monthStart(new Date("2026-12-08T05:00:00Z")).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("stops one visitor after 10 check-ups in a day, even spread over hours", async () => {
    const store = memoryUsageStore();
    const limits = { sitePerDay: 100, sitePerMonth: 100 };
    for (let i = 0; i < 10; i++) {
      const at = new Date(Date.now() - (i + 1) * 2 * 3_600_000 + 60_000);
      store.rows.push({ kind: "check", ipHash: "ip-a", at });
    }
    expect(LIMITS.check.perVisitorPerDay).toBe(10);
    expect(await takeUsage(store, "check", "ip-a", limits)).toEqual({ ok: false, reason: "visitor-day" });
    expect(await takeUsage(store, "check", "ip-b", limits)).toEqual({ ok: true });
  });

  it("check-ups and review pulls share one Google budget", async () => {
    const store = memoryUsageStore();
    const limits = { sitePerDay: 100, sitePerMonth: 2 };
    expect(await takeUsage(store, "check", "ip-a", limits)).toEqual({ ok: true });
    expect(await takeUsage(store, "reviews", "ip-b", limits)).toEqual({ ok: true });
    expect(await takeUsage(store, "check", "ip-c", limits)).toEqual({ ok: false, reason: "month" });
    expect(await takeUsage(store, "reviews", "ip-c", limits)).toEqual({ ok: false, reason: "month" });
    // Reply drafts are Claude calls, counted on their own.
    expect(await takeUsage(store, "reply", "ip-c", limits)).toEqual({ ok: true });
  });

  it("lets one visitor draft replies 10 times a day", async () => {
    const store = memoryUsageStore();
    const limits = { sitePerDay: 100, sitePerMonth: 100 };
    for (let i = 0; i < 10; i++) {
      store.rows.push({ kind: "reply", ipHash: "ip-a", at: new Date(Date.now() - (i + 1) * 2 * 3_600_000 + 60_000) });
    }
    expect(await takeUsage(store, "reply", "ip-a", limits)).toEqual({ ok: false, reason: "visitor-day" });
    expect(await takeUsage(store, "reply", "ip-b", limits)).toEqual({ ok: true });
  });
});
