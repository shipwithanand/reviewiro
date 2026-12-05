import { checkReply, type Industry } from "@reviewiro/core";
import { describe, expect, it } from "vitest";
import { ALL_SAMPLE_SETS, fillSample } from "./samples";

const industryOf = { health: "dental", professional: "law", friendly: "restaurant" } as const satisfies Record<string, Industry>;

describe("sample reviews", () => {
  for (const [name, set] of Object.entries(ALL_SAMPLE_SETS)) {
    const industry = industryOf[name as keyof typeof industryOf];
    for (const phone of ["(555) 014-2290", null]) {
      const check = (text: string) =>
        checkReply(fillSample(text, phone), { industry, business: { phones: phone ? [phone] : [] } });

      it(`${name}: drafts pass the checker unless meant to fail (${phone ? "with" : "no"} phone)`, () => {
        for (const review of set.needsReply) {
          expect(check(review.draft).ok, review.draft).toBe(!review.blocked);
        }
        for (const fix of [...set.held, ...set.risky]) expect(check(fix.suggestion).ok, fix.suggestion).toBe(true);
        for (const reply of set.replied) expect(check(reply.reply).ok, reply.reply).toBe(true);
      });
    }

    it(`${name}: held replies passed our checker, risky old replies don't`, () => {
      for (const fix of set.held) expect(checkReply(fix.sent, { industry }).ok, fix.sent).toBe(true);
      for (const fix of set.risky) expect(checkReply(fix.sent, { industry }).ok, fix.sent).toBe(false);
    });
  }
});
