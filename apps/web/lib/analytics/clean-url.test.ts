import { describe, expect, it } from "vitest";
import { cleanAnalyticsUrl } from "./clean-url";

describe("cleanAnalyticsUrl", () => {
  it("leaves a normal page alone", () => {
    expect(cleanAnalyticsUrl("https://reviewiro.com/pricing")).toBe("https://reviewiro.com/pricing");
  });

  it("hides the approval token", () => {
    expect(cleanAnalyticsUrl("https://reviewiro.com/approve/abc.def-123")).toBe(
      "https://reviewiro.com/approve/[token]",
    );
  });

  it("drops query strings and fragments", () => {
    expect(cleanAnalyticsUrl("https://reviewiro.com/auth/callback?code=secret&email=a%40b.com#x")).toBe(
      "https://reviewiro.com/auth/callback",
    );
  });

  it("only touches paths that start with /approve/", () => {
    expect(cleanAnalyticsUrl("https://reviewiro.com/help/approve/abc")).toBe(
      "https://reviewiro.com/help/approve/abc",
    );
  });
});
