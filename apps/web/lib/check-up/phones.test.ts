import { describe, expect, it } from "vitest";
import { phoneOnPage } from "./phones";

describe("phoneOnPage", () => {
  const phone = "(630) 555-0100";
  it("finds the number in different formats", () => {
    expect(phoneOnPage("<p>Call 630-555-0100</p>", phone)).toBe(true);
    expect(phoneOnPage('<a href="tel:+16305550100">Call</a>', phone)).toBe(true);
    expect(phoneOnPage("<p>(630) 555.0100</p>", phone)).toBe(true);
  });
  it("says no when the page has a different number", () => {
    expect(phoneOnPage("<p>Call 630-555-0199</p>", phone)).toBe(false);
    expect(phoneOnPage("<p>No numbers here</p>", phone)).toBe(false);
  });
});
