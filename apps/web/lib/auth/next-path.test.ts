import { describe, expect, it } from "vitest";
import { safeNextPath } from "./next-path";

describe("where a sign-in link lands", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/onboarding/replies")).toBe("/onboarding/replies");
    expect(safeNextPath("/onboarding?x=1")).toBe("/onboarding?x=1");
  });
  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "onboarding",
    "/\tevil",
  ])("falls back for %j", (next) => {
    expect(safeNextPath(next)).toBe("/onboarding");
  });
});
