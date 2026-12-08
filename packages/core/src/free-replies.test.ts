import { describe, expect, it } from "vitest";
import { buildFreeRepliesPrompt, parseFreeReplies } from "./free-replies";

const options = { businessName: "Maple Street Bistro", businessType: "Restaurant", tone: "warm", length: "medium", language: "auto" } as const;

describe("buildFreeRepliesPrompt", () => {
  it("numbers each review with its stars and first name", () => {
    const { messages } = buildFreeRepliesPrompt(
      [
        { reviewerName: "Jane Doe", rating: 5, text: "Great pancakes" },
        { rating: 2, text: "" },
      ],
      options,
    );
    expect(messages[0]!.content).toContain('<review number="1" stars="5" reviewer="Jane">');
    expect(messages[0]!.content).toContain('<review number="2" stars="2">\n(no words, rating only)');
  });

  it("names the business, tone, length and language", () => {
    const { system } = buildFreeRepliesPrompt([{ rating: 5 }], { ...options, tone: "professional", length: "short", language: "Spanish", signOff: "Maria, owner" });
    expect(system).toContain("Maple Street Bistro, a restaurant");
    expect(system).toContain("Polite, calm and professional.");
    expect(system).toContain("One or two sentences.");
    expect(system).toContain("in Spanish");
    expect(system).toContain("sign-off on its own line: Maria, owner");
  });

  it("answers in the review's language by default", () => {
    expect(buildFreeRepliesPrompt([{ rating: 5 }], options).system).toContain("same language as its review");
  });

  it("caps review length and count", () => {
    const long = "a".repeat(5000);
    const { messages } = buildFreeRepliesPrompt(Array.from({ length: 8 }, () => ({ rating: 9, text: long })), options);
    expect(messages[0]!.content.match(/<review /g)).toHaveLength(5);
    expect(messages[0]!.content).toContain('stars="5"');
    expect(messages[0]!.content).not.toContain("a".repeat(2001));
  });
});

describe("parseFreeReplies", () => {
  it("reads the replies, even with words around the JSON", () => {
    expect(parseFreeReplies('Here you go:\n{"replies": ["Thanks!", "Sorry, **Jane**."]}', 2)).toEqual(["Thanks!", "Sorry, Jane."]);
  });

  it("rejects the wrong count, empty replies and broken JSON", () => {
    expect(parseFreeReplies('{"replies": ["Thanks!"]}', 2)).toBeNull();
    expect(parseFreeReplies('{"replies": ["Thanks!", " "]}', 2)).toBeNull();
    expect(parseFreeReplies("{replies: nope", 1)).toBeNull();
    expect(parseFreeReplies(null, 1)).toBeNull();
  });
});
