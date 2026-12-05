import { describe, expect, it } from "vitest";
import { checkReply } from "@reviewiro/core";
import { demoReviews, shops } from "./samples";

describe("sample replies on the website", () => {
  it.each([...demoReviews, ...shops])("passes checkReply: $reply", ({ reply, industry }) => {
    expect(checkReply(reply, { industry })).toEqual({ ok: true, issues: [] });
  });

  it("never repeats a private word from the review", () => {
    for (const { text, reply } of demoReviews) {
      for (const part of text) {
        if (typeof part !== "string") expect(reply.toLowerCase()).not.toContain(part.private);
      }
    }
  });
});
