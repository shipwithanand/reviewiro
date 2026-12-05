import { describe, expect, it, vi } from "vitest";
import { checkReply } from "./check-reply";
import type { BusinessInput, DraftModel, ReplyTone } from "./drafting";
import { INDUSTRIES, type Industry } from "./industries";
import { ruleLabelsFor, ruleStates } from "./rule-labels";
import { buildSafeVersionPrompt, suggestSafeVersion, templateReply } from "./safe-version";

const dental: BusinessInput = {
  name: "Maple Grove Dental",
  industry: "dental",
  tone: "warm",
  signOff: "The Maple Grove Dental team",
  phone: "(555) 014-2290",
};
const sarah = { reviewerName: "Sarah M.", starRating: 5, comment: "Dr. Patel was so gentle with my crown replacement." };
const unsafe = "Thanks Sarah! So glad your crown went well. See you at your 6-month check-up!";

describe("templateReply", () => {
  const industries = Object.keys(INDUSTRIES) as Industry[];
  const tones: ReplyTone[] = ["warm", "professional", "brief"];
  const reviews = [
    { reviewerName: "Sarah M.", starRating: 5, comment: "Lovely!" },
    { reviewerName: "James", starRating: 2, comment: "Long wait and a surprise bill." },
    { reviewerName: null, starRating: 1, comment: null },
    { reviewerName: "O'Neil", starRating: 3, comment: "Okay." },
  ];

  for (const industry of industries) {
    for (const tone of tones) {
      for (const phone of ["(555) 014-2290", null]) {
        it(`passes the checker: ${industry}, ${tone}, ${phone ? "with" : "no"} phone`, () => {
          for (const review of reviews) {
            const business = { name: "Test", industry, tone, phone, signOff: "The team" };
            const text = templateReply(review, business);
            const check = checkReply(text, { industry, business: { phones: phone ? [phone] : [] } });
            expect(check.issues, text).toEqual([]);
          }
        });
      }
    }
  }

  it("never uses the reviewer's name for a strict business", () => {
    expect(templateReply(sarah, dental)).not.toContain("Sarah");
  });
  it("greets by first name for a friendly business", () => {
    expect(templateReply(sarah, { ...dental, industry: "restaurant" })).toContain("Sarah!");
  });
  it("invites an unhappy reviewer to call the business's own number", () => {
    expect(templateReply({ starRating: 2, comment: "Not great." }, dental)).toContain("(555) 014-2290");
  });
  it("ends with the sign-off on its own line", () => {
    expect(templateReply(sarah, dental).endsWith("\n\nThe Maple Grove Dental team")).toBe(true);
  });
});

describe("suggestSafeVersion", () => {
  it("uses the template when there is no model", async () => {
    const result = await suggestSafeVersion({ text: unsafe, review: sarah, business: dental });
    expect(result.from).toBe("template");
    expect(result.check.ok).toBe(true);
  });

  it("uses the model's rewrite once it passes the checker", async () => {
    const model = vi.fn<DraftModel>()
      .mockResolvedValueOnce("So glad your crown went well!")
      .mockResolvedValueOnce("Thanks so much! We're so glad the team helped you feel calm.");
    const result = await suggestSafeVersion({ text: unsafe, review: sarah, business: dental, model });
    expect(result).toMatchObject({ from: "model", text: "Thanks so much! We're so glad the team helped you feel calm." });
    expect(model).toHaveBeenCalledTimes(2);
  });

  it("falls back to the template when the model never gets it right", async () => {
    const model: DraftModel = async () => "Hope your crown feels great!";
    const result = await suggestSafeVersion({ text: unsafe, review: sarah, business: dental, model });
    expect(result.from).toBe("template");
    expect(result.check.ok).toBe(true);
  });

  it("falls back to the template when the model errors or declines", async () => {
    const failing: DraftModel = async () => {
      throw new Error("network");
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await suggestSafeVersion({ text: unsafe, review: sarah, business: dental, model: failing })).from).toBe("template");
    spy.mockRestore();
    expect((await suggestSafeVersion({ text: unsafe, review: sarah, business: dental, model: async () => null })).from).toBe(
      "template",
    );
  });

  it("tells the model what the owner wrote and what was wrong with it", () => {
    const prompt = buildSafeVersionPrompt({ text: unsafe, review: sarah, business: dental });
    const message = prompt.messages[0]!.content;
    expect(message).toContain(unsafe);
    expect(message).toContain('"crown"');
    expect(message).toContain("check-up");
  });
});

describe("rule labels", () => {
  it("shows health rules for a dental office and not for a cafe", () => {
    expect(ruleLabelsFor("dental").map((r) => r.rule)).toContain("health-treatment");
    expect(ruleLabelsFor("restaurant").map((r) => r.rule)).not.toContain("health-treatment");
  });
  it("marks the rules a reply breaks", () => {
    const states = ruleStates("dental", checkReply(unsafe, { industry: "dental" }));
    expect(states.find((s) => s.rule === "health-treatment")?.state).toBe("block");
    expect(states.find((s) => s.rule === "health-billing")?.state).toBe("pass");
  });
});
