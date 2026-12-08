import { describe, expect, it } from "vitest";
import { fakePlacesClient } from "../check-up/fake-places";
import { draftReplies, loadReviews, readDraftInput } from "./service";

const good = { businessName: "Maple Street Bistro", tone: "warm", length: "medium", language: "auto", reviews: [{ rating: 5, text: "Great!" }] };

describe("loadReviews", () => {
  it("returns the business and up to 5 reviews, original text first", async () => {
    const result = await loadReviews(fakePlacesClient, "FAKE_maple_street_bistro");
    expect(result?.business.name).toBe("Maple Street Bistro");
    expect(result?.reviews).toHaveLength(5);
    expect(result?.reviews[0]).toMatchObject({ reviewerName: "Jenna Morales", rating: 5, when: "4 months ago" });
    expect(result?.reviews[4]?.text).toBe("");
  });

  it("is null for an unknown or malformed place", async () => {
    expect(await loadReviews(fakePlacesClient, "FAKE_nobody_here_at_all")).toBeNull();
    expect(await loadReviews(fakePlacesClient, "../etc")).toBeNull();
  });
});

describe("readDraftInput", () => {
  it("accepts a normal request", () => {
    expect(readDraftInput(good)?.reviews).toEqual([{ rating: 5, text: "Great!", reviewerName: null }]);
  });

  it("rejects bad options, ratings and too many reviews", () => {
    expect(readDraftInput({ ...good, tone: "rude" })).toBeNull();
    expect(readDraftInput({ ...good, language: "Klingon" })).toBeNull();
    expect(readDraftInput({ ...good, reviews: [{ rating: 6 }] })).toBeNull();
    expect(readDraftInput({ ...good, reviews: Array(6).fill({ rating: 5 }) })).toBeNull();
    expect(readDraftInput({ ...good, reviews: [] })).toBeNull();
    expect(readDraftInput(null)).toBeNull();
  });
});

describe("draftReplies", () => {
  it("tries once more when the first answer is unusable", async () => {
    const answers = ["not json", '{"replies": ["Thank you!"]}'];
    let calls = 0;
    const replies = await draftReplies(async () => answers[calls++] ?? null, readDraftInput(good)!);
    expect(replies).toEqual(["Thank you!"]);
    expect(calls).toBe(2);
  });

  it("gives up after two bad answers", async () => {
    expect(await draftReplies(async () => "nope", readDraftInput(good)!)).toBeNull();
  });
});
