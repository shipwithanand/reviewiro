import { describe, expect, it } from "vitest";
import { checkReply } from "@reviewiro/core";
import { negativeExample, negativeReviewTemplates, positiveExample } from "./templates";

describe("reply templates in the guides", () => {
  const safe = [...negativeReviewTemplates.map((t) => t.reply), positiveExample.safe, negativeExample.safe];

  it.each(safe)("passes checkReply with dental rules: %s", (reply) => {
    expect(checkReply(reply, { industry: "dental" })).toEqual({ ok: true, issues: [] });
  });

  it.each([positiveExample.unsafe, negativeExample.unsafe])("the 'don't do this' examples are blocked: %s", (reply) => {
    expect(checkReply(reply, { industry: "dental" }).ok).toBe(false);
  });
});
