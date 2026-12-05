import { describe, expect, it } from "vitest";
import { type CheckReplyOptions, checkReply, MAX_REPLY_LENGTH } from "./check-reply";
import { INDUSTRIES, type Industry, rulePackFor } from "./industries";

const ALL_INDUSTRIES = Object.keys(INDUSTRIES) as Industry[];
const HEALTH: Industry[] = ["dental", "medical", "vet"];
const PROFESSIONAL: Industry[] = ["law", "accounting"];
const FRIENDLY: Industry[] = ["restaurant", "retail", "home_services", "other"];

/** The rule ids a reply trips, in order. */
function rulesFor(text: string, industry: Industry, business?: CheckReplyOptions["business"]) {
  return checkReply(text, { industry, business }).issues.map((issue) => issue.rule);
}

function expectBlocked(text: string, industry: Industry, rule: string) {
  const result = checkReply(text, { industry });
  expect(result.ok, `expected "${text}" to be blocked`).toBe(false);
  expect(result.issues.map((i) => i.rule)).toContain(rule);
}

function expectClean(text: string, industry: Industry, business?: CheckReplyOptions["business"]) {
  expect(checkReply(text, { industry, business })).toEqual({ ok: true, issues: [] });
}

describe("industries", () => {
  it("puts regulated businesses in the strict pack", () => {
    for (const industry of [...HEALTH, ...PROFESSIONAL]) expect(rulePackFor(industry)).toBe("strict");
    for (const industry of FRIENDLY) expect(rulePackFor(industry)).toBe("friendly");
  });
});

describe("safe replies pass", () => {
  const everywhere = [
    "Thank you for the kind words! Our team works hard to make everyone feel welcome.",
    "We really appreciate you taking the time to write this.",
    "Thank you for telling us. We take feedback like this seriously. Please call our office and ask for the manager, so we can talk privately.",
    "We're sorry to hear this wasn't what you hoped for. Please reach out at your convenience so we can make it right.",
    "Feel free to call us anytime. We'd love to hear more.",
    "What a lovely message. It made our whole team smile!",
    "Thank you for the positive review!",
    "Our passion lies in making people feel comfortable.",
    "We can always count on neighbors like you.",
  ];

  it.each(ALL_INDUSTRIES.flatMap((industry) => everywhere.map((text) => [industry, text] as const)))(
    "%s: %s",
    (industry, text) => expectClean(text, industry),
  );

  it.each([
    "Thank you for coming in! We hope you loved the pancakes.",
    "Welcome back anytime, and enjoy the new look.",
    "So glad the cleaning crew did a great job on your carpets.",
    "Thanks for choosing us for your birthday dinner. See you again soon!",
    "Your order is on its way, and we can't wait to see you again.",
  ])("friendly businesses can talk about the visit: %s", (text) => {
    for (const industry of FRIENDLY) expectClean(text, industry);
  });

  it("handles curly quotes without tripping anything", () => {
    expectClean("We’re so glad you’re happy. Thank you!", "dental");
  });
});

describe("empty and too long", () => {
  it.each(["", "   ", "\n\t"])("blocks an empty reply: %j", (text) => {
    const result = checkReply(text, { industry: "restaurant" });
    expect(result.ok).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({ rule: "empty", message: "Write a reply before posting." });
  });

  it("blocks a reply over Google's limit and marks the extra part", () => {
    const text = "a".repeat(MAX_REPLY_LENGTH + 10);
    const result = checkReply(text, { industry: "retail" });
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: "too-long", start: MAX_REPLY_LENGTH, end: text.length });
  });

  it("allows a reply exactly at the limit", () => {
    expect(checkReply("a".repeat(MAX_REPLY_LENGTH), { industry: "retail" }).ok).toBe(true);
  });
});

describe("links and email addresses (every business)", () => {
  it.each([
    ["See https://example.com/menu for more.", "https://example.com/menu"],
    ["Visit www.example.com today", "www.example.com"],
    ["Book at example.com.", "example.com"],
    ["Book at book.mapledental.co/new", "book.mapledental.co/new"],
    ["Find us at bit.ly/abc123", "bit.ly/abc123"],
    ["Email us at hello@example.com", "hello@example.com"],
    ["Write to front.desk+reviews@maple-dental.org!", "front.desk+reviews@maple-dental.org"],
    ["Our site is EXAMPLE.COM", "EXAMPLE.COM"],
  ])("blocks %s", (text, match) => {
    for (const industry of ALL_INDUSTRIES) expectBlocked(text, industry, "links");
    const issue = checkReply(text, { industry: "retail" }).issues.find((i) => i.rule === "links");
    expect(issue?.match).toBe(match);
  });

  it.each(["Thanks, e.g. for the note.", "Dr.Patel says hi", "We're open 9 a.m. to 5 p.m."])(
    "does not treat ordinary dots as links: %s",
    (text) => expect(rulesFor(text, "retail")).not.toContain("links"),
  );
});

describe("phone numbers (every business)", () => {
  const business = { phones: ["(555) 123-4567"] };

  it.each([
    "Call us at (555) 123-4567.",
    "Call us at 555-123-4567.",
    "Call us at 555.123.4567.",
    "Call us at +1 555 123 4567.",
    "Call us at 5551234567.",
    "Call us at 123-4567.",
  ])("allows the business's own number: %s", (text) => {
    for (const industry of ALL_INDUSTRIES) expectClean(text, industry, business);
  });

  it.each([
    ["Call my cell at (555) 987-6543.", "(555) 987-6543"],
    ["Text 555-987-6543 anytime.", "555-987-6543"],
    ["Reach the manager on 987-6543.", "987-6543"],
  ])("blocks any other number: %s", (text, match) => {
    const result = checkReply(text, { industry: "restaurant", business });
    expect(result.ok).toBe(false);
    expect(result.issues).toEqual([expect.objectContaining({ rule: "phone-numbers", match })]);
  });

  it("blocks every number when the business has none on file", () => {
    expectBlocked("Call (555) 123-4567.", "retail", "phone-numbers");
  });

  it("reports one number once, not also its last seven digits", () => {
    expect(rulesFor("Call 555-987-6543.", "retail")).toEqual(["phone-numbers"]);
  });

  it.each(["We opened in 2019.", "Open 9-5 on weekdays.", "Order #12345 is ready.", "Since 1998-2024"])(
    "ignores other numbers: %s",
    (text) => expect(rulesFor(text, "retail")).toEqual([]),
  );
});

describe("promotions (every business)", () => {
  it.each([
    "Come back for 20% off your next order!",
    "Enjoy 15 percent off next time.",
    "Here's $10 off your next visit.",
    "We'd love to offer you a discount.",
    "Your next meal is discounted.",
    "Here's a coupon for you.",
    "Use code SORRY10 at checkout.",
    "Use promo code THANKS.",
    "Ask about our promotion.",
    "We'll send you a voucher.",
    "Please accept a gift card from us.",
    "Check out our special offer.",
    "We have great deals every Tuesday.",
    "BOGO tacos every Monday!",
    "Buy one, get one on all coffees.",
    "Half-price appetizers at happy hour.",
    "Everything is on sale this week.",
    "Dessert is on the house next time.",
    "Your next drink is on us.",
    "Next time it's on us!",
    "We'd love to give you a free meal.",
    "Come in for a free consultation.",
    "We'll fix it for free.",
    "We'll redo it at no cost.",
    "Enjoy a complimentary dessert.",
  ])("blocks %s", (text) => {
    for (const industry of ALL_INDUSTRIES) expectBlocked(text, industry, "promotions");
  });

  it.each(["Feel free to reach out.", "Count on us anytime.", "We're free on weekends if you'd like to talk.", "Rely on us."])(
    "does not block %s",
    (text) => expect(rulesFor(text, "restaurant")).not.toContain("promotions"),
  );
});

describe("review incentives (every business)", () => {
  it.each([
    "Would you consider updating your review?",
    "We hope you'll change your rating.",
    "Please remove this review.",
    "Could you take down the post?",
    "If you update your review, we'll make it right.",
    "We'd love a 5-star review next time.",
    "We give a gift for your review.",
    "Get a free dessert in exchange for a review.",
    "In return for an honest review, we'll send a thank you.",
  ])("blocks %s", (text) => {
    for (const industry of ALL_INDUSTRIES) expectBlocked(text, industry, "review-incentives");
  });

  it("does not block a plain thank-you for the review", () => {
    expect(rulesFor("Thank you for your review!", "retail")).toEqual([]);
  });
});

describe("arguing (every business, warning only)", () => {
  it.each([
    "You're wrong about the wait time.",
    "That's simply not true.",
    "This is false.",
    "This is a fake review.",
    "You never even came in.",
    "You clearly didn't read the menu.",
    "You should have asked a server.",
    "You were rude to our staff.",
    "For the record, we were fully staffed.",
    "That claim is ridiculous.",
    "The reviewer lied.",
  ])("warns on %s", (text) => {
    const result = checkReply(text, { industry: "restaurant" });
    expect(result.ok).toBe(true);
    expect(result.issues.map((i) => i.rule)).toContain("arguing");
    expect(result.issues.find((i) => i.rule === "arguing")?.severity).toBe("warn");
  });
});

describe("health: visits and appointments (dental, medical, vet)", () => {
  it.each([
    "Thank you for coming in!",
    "Thanks for choosing us.",
    "Thank you for trusting us with your smile.",
    "We're glad your visit went well.",
    "Glad your appointment was quick.",
    "We hope your recovery is going well.",
    "Your results look great.",
    "When you came in last week, we were short-staffed.",
    "We're sorry about the wait during your exam.",
    "We look forward to seeing you again.",
    "See you at your next checkup!",
    "Welcome back!",
    "We love having you as our patient.",
    "As a longtime patient, you know we care.",
    "You've been a patient here for years.",
    "We were happy we treated you.",
    "Give your dog a hug from us.",
    "We hope your daughter feels better.",
    "Thank you for visiting us.",
  ])("blocks %s", (text) => {
    for (const industry of HEALTH) expectBlocked(text, industry, "health-visit");
  });

  it("does not apply to friendly businesses", () => {
    expect(rulesFor("Thank you for coming in! See you again.", "restaurant")).toEqual([]);
  });

  it("allows 'at your convenience'", () => {
    expectClean("Please call our office at your convenience.", "dental");
  });
});

describe("health: treatments and health details", () => {
  it.each([
    // dental
    "We're glad the cleaning went smoothly.",
    "Your new crown looks great!",
    "Root canals are never fun.",
    "Sorry the filling hurt.",
    "We're happy you love your veneers.",
    "Wisdom teeth can be tough.",
    "Invisalign takes patience.",
    "We use gentle numbing.",
    // medical
    "We hope the surgery helped.",
    "Your diagnosis must have been hard.",
    "We're sorry the prescription was delayed.",
    "Your blood work came back fine.",
    "Flu shots are quick here.",
    "We're glad the physical therapy is working.",
    "Living with diabetes is hard.",
    "Anxiety is so common.",
    "Pregnancy is an exciting time.",
    // vet
    "We're glad Biscuit's surgery went well.",
    "Spaying is a big step.",
    "Heartworm prevention matters.",
    "Saying goodbye when a pet is put to sleep is hard.",
  ])("blocks %s", (text) => {
    for (const industry of HEALTH) expectBlocked(text, industry, "health-treatment");
  });

  it("catches treatment words written with odd hyphens and spacing", () => {
    expectBlocked("Your root‑canal went well.", "dental", "health-treatment");
    expectBlocked("We're glad the x‐ray was quick.", "dental", "health-treatment");
    expectBlocked("The deep  cleaning took a while.", "dental", "health-treatment");
  });

  it("is not fooled by capital letters", () => {
    expectBlocked("ROOT CANAL", "dental", "health-treatment");
  });

  it("does not apply to friendly businesses", () => {
    expect(rulesFor("The cleaning crew did great.", "home_services")).toEqual([]);
  });
});

describe("health: bills, payments and insurance", () => {
  it.each([
    "We'll look into the insurance issue.",
    "Sorry about the bill.",
    "Our billing team will call.",
    "Your copay should have been lower.",
    "Your co-pay was correct.",
    "Medicare covers this.",
    "We're in network with most plans.",
    "We don't accept that coverage.",
    "The claim was denied by the insurer.",
    "Your deductible resets in January.",
    "We'll refund the difference.",
    "The cost was explained up front.",
    "That's a $200 charge.",
    "We offer payment plans.",
    "Out-of-pocket costs vary.",
    "Delta Dental is accepted here.",
  ])("blocks %s", (text) => {
    for (const industry of HEALTH) expectBlocked(text, industry, "health-billing");
  });

  it("does not block 'pay us a visit' as billing", () => {
    expect(rulesFor("Please pay attention to our hours.", "dental")).not.toContain("health-billing");
  });
});

describe("health: staff names (warning only)", () => {
  it.each(["Dr. Patel loved meeting you.", "Dr Patel says thanks.", "Hygienist Maria will be glad to hear it.", "Nurse Joy sends her best."])(
    "warns on %s",
    (text) => {
      const result = checkReply(text, { industry: "dental" });
      const issue = result.issues.find((i) => i.rule === "staff-names");
      expect(issue?.severity).toBe("warn");
    },
  );

  it("warns on names from the business's team list", () => {
    const result = checkReply("Maria and Jo said thank you!", {
      industry: "medical",
      business: { staffNames: ["Maria", "Jo"] },
    });
    expect(result.ok).toBe(true);
    expect(result.issues.map((i) => [i.rule, i.match])).toEqual([
      ["staff-names", "Maria"],
      ["staff-names", "Jo"],
    ]);
  });

  it("does not double-report 'Dr. Patel' when Patel is also on the team list", () => {
    const result = checkReply("Dr. Patel says thanks.", {
      industry: "dental",
      business: { staffNames: ["Patel"] },
    });
    expect(result.issues.filter((i) => i.rule === "staff-names")).toHaveLength(1);
  });

  it("does not warn about names for other businesses", () => {
    expectClean("Maria says thank you!", "restaurant", { staffNames: ["Maria"] });
  });

  it("ignores blank team names", () => {
    expectClean("Thank you!", "dental", { staffNames: ["", "  "] });
  });
});

describe("professional: cases and client work (law, accounting)", () => {
  it.each([
    "We're glad your case went well.",
    "Congratulations on the settlement!",
    "Thank you for trusting us with your divorce.",
    "Thanks for choosing us.",
    "Thank you for your business.",
    "It was a pleasure working with you.",
    "We were proud to represent you. We represented you well.",
    "As a longtime client, you know our team.",
    "You've been a client for years.",
    "We're glad we won the case.",
    "Court dates are stressful.",
    "DUI charges are scary.",
    "We're glad your tax return was on time.",
    "The IRS audit is behind you.",
    "Bankruptcy is a fresh start.",
    "Your paperwork is all set.",
    "Sorry about the accident.",
  ])("blocks %s", (text) => {
    for (const industry of PROFESSIONAL) expectBlocked(text, industry, "professional-matter");
  });

  it("does not apply to health or friendly businesses", () => {
    expect(rulesFor("Congratulations on the settlement!", "dental")).not.toContain("professional-matter");
    expect(rulesFor("Congratulations on the settlement!", "retail")).toEqual([]);
  });
});

describe("professional: fees", () => {
  it.each([
    "Our fees are fair.",
    "The retainer covers it.",
    "Sorry about the bill.",
    "Our hourly rate is listed online.",
    "We charged what was quoted.",
    "We'll refund your payment.",
    "That was a $500 invoice.",
    "We work on contingency.",
    "We try to stay affordable.",
  ])("blocks %s", (text) => {
    for (const industry of PROFESSIONAL) expectBlocked(text, industry, "professional-fees");
  });
});

describe("issue details", () => {
  it("gives the exact position of each match, for highlighting", () => {
    const text = "Sorry about your root canal and the bill.";
    const result = checkReply(text, { industry: "dental" });
    for (const issue of result.issues) {
      expect(text.slice(issue.start, issue.end)).toBe(issue.match);
    }
    expect(result.issues.map((i) => i.match)).toEqual(["root canal", "bill"]);
  });

  it("keeps positions right when the reply has curly quotes", () => {
    const text = "We’re sorry. You’re a valued patient. About the bill, it’s on us.";
    const result = checkReply(text, { industry: "dental" });
    for (const issue of result.issues) {
      expect(text.slice(issue.start, issue.end)).toBe(issue.match);
    }
    expect(result.issues.map((i) => i.rule)).toEqual(["health-visit", "health-billing", "promotions"]);
  });

  it("lists issues in the order they appear", () => {
    const result = checkReply("Use code SAVE20 at example.com or call 555-987-6543.", { industry: "retail" });
    expect(result.issues.map((i) => i.rule)).toEqual(["promotions", "links", "phone-numbers"]);
    const starts = result.issues.map((i) => i.start);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  });

  it("reports every occurrence, not just the first", () => {
    const result = checkReply("Insurance, insurance, insurance.", { industry: "dental" });
    expect(result.issues.filter((i) => i.rule === "health-billing")).toHaveLength(3);
  });

  it("passes with warnings only", () => {
    const result = checkReply("Dr. Patel says thank you!", { industry: "dental" });
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(1);
  });

  it("uses plain words in every message", () => {
    const texts = [
      "Sorry about your root canal, the bill and the insurance. Dr. Patel says hi. Use code X at example.com or 555-987-6543. That's not true. Please update your review.",
      "Your case, our fees.",
    ];
    const messages = [
      ...checkReply(texts[0]!, { industry: "dental" }).issues,
      ...checkReply(texts[1]!, { industry: "law" }).issues,
    ].map((i) => i.message);
    expect(messages.length).toBeGreaterThan(8);
    for (const message of messages) {
      expect(message).not.toMatch(/\b(PHI|HIPAA|violation|illegal|prohibited|error)\b/i);
      expect(message.endsWith(".")).toBe(true);
    }
  });
});

describe("real-world replies", () => {
  it("blocks the kind of reply that led to a $50,000 penalty", () => {
    const reply =
      "We're sorry you were unhappy. Our records show you came in on March 3 for a cleaning and declined the x-rays your dentist recommended. Your insurance didn't cover the visit.";
    const result = checkReply(reply, { industry: "dental" });
    expect(result.ok).toBe(false);
    expect(new Set(result.issues.map((i) => i.rule))).toEqual(
      new Set(["health-visit", "health-treatment", "health-billing"]),
    );
  });

  it("passes the calm version of the same reply", () => {
    expectClean(
      "Thank you for telling us. We take every concern seriously and would like to talk privately. Please call our office at your convenience.",
      "dental",
    );
  });

  it("blocks a law firm reply that confirms the client", () => {
    expect(
      checkReply("We're sorry you felt rushed. We got you a great settlement after your accident, and our fees were fair.", {
        industry: "law",
      }).ok,
    ).toBe(false);
  });

  it("blocks a restaurant bribe for a better rating", () => {
    const result = checkReply("So sorry about the cold soup! Change your rating and your next meal is on us.", {
      industry: "restaurant",
    });
    expect(result.issues.map((i) => i.rule)).toEqual(["review-incentives", "promotions"]);
  });
});
