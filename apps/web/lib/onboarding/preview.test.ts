import { describe, expect, it } from "vitest";
import { checkReply, INDUSTRIES, type Industry, type ReplyTone } from "@reviewiro/core";
import { BUSINESS_TYPES, ruleSummaryFor } from "./options";
import { buildPreview } from "./preview";

const industries = Object.keys(INDUSTRIES) as Industry[];
const tones: ReplyTone[] = ["warm", "professional", "brief"];
const phone = "(555) 014-2290";

describe("onboarding live preview", () => {
  for (const industry of industries) {
    for (const tone of tones) {
      for (const withPhone of [true, false]) {
        it(`passes checkReply: ${industry}, ${tone}, ${withPhone ? "with" : "without"} phone`, () => {
          const preview = buildPreview({
            industry,
            tone,
            signOff: "The Maple Grove team",
            phone: withPhone ? phone : null,
          });
          for (const pair of [preview.happy, preview.unhappy]) {
            const result = checkReply(pair.reply, { industry, business: { phones: [phone] } });
            expect(result.issues.filter((issue) => issue.severity === "block")).toEqual([]);
          }
        });
      }
    }
  }

  it("adds the sign-off on its own line", () => {
    expect(buildPreview({ industry: "dental", tone: "brief", signOff: "Dr. Lee and the team" }).happy.reply).toMatch(
      /\nDr\. Lee and the team$/,
    );
  });

  it("uses the phone only when inviting a call", () => {
    expect(buildPreview({ industry: "dental", tone: "warm", phone, inviteCall: true }).unhappy.reply).toContain(phone);
    expect(buildPreview({ industry: "dental", tone: "warm", phone, inviteCall: false }).unhappy.reply).not.toContain(phone);
  });

  it("never uses the reviewer's name for strict businesses", () => {
    for (const industry of industries.filter((i) => INDUSTRIES[i].pack === "strict")) {
      for (const tone of tones) {
        expect(buildPreview({ industry, tone }).happy.reply).not.toContain("Sarah");
      }
    }
  });
});

describe("onboarding choices", () => {
  it("offers every business type exactly once", () => {
    expect(BUSINESS_TYPES.map((option) => option.value).sort()).toEqual([...industries].sort());
  });

  it("shows example replies that pass checkReply", () => {
    for (const industry of industries) {
      expect(checkReply(ruleSummaryFor(industry).example, { industry }).ok).toBe(true);
    }
  });
});
