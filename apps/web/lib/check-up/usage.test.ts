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
});
