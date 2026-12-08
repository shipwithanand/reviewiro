import { describe, expect, it } from "vitest";
import { LIMITS, memoryUsageStore, takeUsage } from "./usage";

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
});
