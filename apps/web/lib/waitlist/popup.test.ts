import { describe, expect, it } from "vitest";
import { readPopupMemory, shouldShowPopup } from "./popup";

const now = Date.UTC(2026, 11, 5);
const day = 24 * 60 * 60 * 1000;

describe("shouldShowPopup", () => {
  it("shows on marketing pages for a first-time visitor", () => {
    expect(shouldShowPopup("/", {}, now)).toBe(true);
    expect(shouldShowPopup("/pricing", {}, now)).toBe(true);
  });

  it("never shows on the early-access page", () => {
    expect(shouldShowPopup("/early-access", {}, now)).toBe(false);
  });

  it("stays away for 30 days after it is closed", () => {
    expect(shouldShowPopup("/", { closedAt: now - 2 * day }, now)).toBe(false);
    expect(shouldShowPopup("/", { closedAt: now - 31 * day }, now)).toBe(true);
  });

  it("never shows again once they joined", () => {
    expect(shouldShowPopup("/", { joined: true }, now)).toBe(false);
  });
});

describe("readPopupMemory", () => {
  it("treats missing or broken data as a fresh visitor", () => {
    expect(readPopupMemory(null)).toEqual({});
    expect(readPopupMemory("not json")).toEqual({});
    expect(readPopupMemory("null")).toEqual({});
  });

  it("reads what we saved", () => {
    expect(readPopupMemory('{"closedAt":5}')).toEqual({ closedAt: 5 });
  });
});
