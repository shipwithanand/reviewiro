import { describe, expect, it, vi } from "vitest";
import { fakePlacesClient } from "./fake-places";
import { cleanQuery, lookupBusinesses, runCheckUp } from "./service";

const deps = { places: fakePlacesClient, readSite: vi.fn(async () => "mismatch" as const), now: new Date("2026-12-08T18:00:00Z") };

describe("runCheckUp", () => {
  it("grades the business against the top 3 for the search, leaving itself out", async () => {
    const view = await runCheckUp(deps, "FAKE_maple_street_bistro", "brunch");
    expect(view).not.toBeNull();
    expect(view!.comparedWith).toEqual(["Sunny Side Kitchen", "The Early Bird Cafe", "Juniper Table"]);
    expect(view!.result.comparison.neighbors.reviewCount).toBe(212);
    expect(view!.industry).toBe("restaurant");
    const ids = view!.result.checks.map((c) => `${c.id}:${c.grade}`);
    expect(ids).toContain("category:worth");
    expect(ids).toContain("website:worth");
    expect(ids).toContain("recent-reviews:worth");
  });

  it("finds where the business comes in the results for the search, from one call", async () => {
    const searchText = vi.spyOn(fakePlacesClient, "searchText");
    const view = await runCheckUp(deps, "FAKE_maple_street_bistro", "brunch");
    expect(view!.rank).toBe(4);
    expect(view!.rankDepth).toBe(5);
    expect(searchText).toHaveBeenCalledTimes(1);
    expect(searchText.mock.calls[0]![1].limit).toBe(20);
    searchText.mockRestore();
  });

  it("gives no rank when the business isn't in the results", async () => {
    const places = { ...fakePlacesClient, searchText: async () => [] };
    const view = await runCheckUp({ ...deps, places }, "FAKE_maple_street_bistro", "brunch");
    expect(view!.rank).toBeNull();
    expect(view!.rankDepth).toBe(0);
  });

  it("returns null for an unknown or malformed place", async () => {
    expect(await runCheckUp(deps, "FAKE_nobody_here_at_all", "brunch")).toBeNull();
    expect(await runCheckUp(deps, "../x", "brunch")).toBeNull();
  });
});

describe("lookupBusinesses", () => {
  it("lists matches with their type", async () => {
    const found = await lookupBusinesses(fakePlacesClient, "maple street");
    expect(found[0]).toMatchObject({ name: "Maple Street Bistro", typeLabel: "Restaurant" });
  });
});

describe("cleanQuery", () => {
  it("accepts ordinary searches and rejects odd input", () => {
    expect(cleanQuery("  brunch   near me ", 60)).toBe("brunch near me");
    expect(cleanQuery("Joe's Pizza & Subs, Naperville", 120)).toBe("Joe's Pizza & Subs, Naperville");
    expect(cleanQuery("a", 60)).toBeNull();
    expect(cleanQuery("<script>", 60)).toBeNull();
    expect(cleanQuery(42, 60)).toBeNull();
  });
});
