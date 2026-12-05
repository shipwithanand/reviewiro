import { describe, expect, it } from "vitest";
import { checkReply } from "./check-reply";

describe("checkReply", () => {
  it("passes a warm, plain reply", () => {
    const result = checkReply("Thank you for the kind words! We're glad you stopped by.", {
      pack: "friendly",
    });
    expect(result).toEqual({ ok: true, issues: [] });
  });

  it("blocks an empty reply", () => {
    const result = checkReply("   ", { pack: "friendly" });
    expect(result.ok).toBe(false);
    expect(result.issues.map((i) => i.rule)).toContain("empty");
  });

  it.each(["See https://example.com", "Visit www.example.com", "Book at example.com"])(
    "blocks links: %s",
    (text) => {
      const result = checkReply(text, { pack: "strict" });
      expect(result.ok).toBe(false);
      expect(result.issues.map((i) => i.rule)).toContain("no-links");
    },
  );
});
