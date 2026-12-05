import { describe, expect, it } from "vitest";
import { canOpenStep, currentStep, homePath, type OnboardingState } from "./steps";

const owner = (patch: Partial<OnboardingState> = {}): OnboardingState => ({
  orgId: "org",
  role: "owner",
  businessType: "dental",
  completed: false,
  ...patch,
});

describe("where a signed-in person goes", () => {
  it("starts with the business step before there is an organization", () => {
    expect(currentStep(null)).toBe("business");
    expect(homePath(null)).toBe("/onboarding/business");
  });
  it("stays on the business step until a type is picked", () => {
    expect(currentStep(owner({ businessType: null }))).toBe("business");
  });
  it("moves to replies once the business type is saved", () => {
    expect(currentStep(owner())).toBe("replies");
  });
  it("is done once setup is complete", () => {
    expect(homePath(owner({ completed: true }))).toBe("/onboarding/done");
  });
  it("never puts a teammate through owner setup", () => {
    expect(currentStep(owner({ role: "approver", businessType: null }))).toBe("done");
  });
});

describe("opening a step directly", () => {
  it("can't skip ahead", () => {
    expect(canOpenStep(null, "replies")).toBe(false);
    expect(canOpenStep(owner(), "done")).toBe(false);
  });
  it("can go back to change an answer", () => {
    expect(canOpenStep(owner({ completed: true }), "business")).toBe(true);
    expect(canOpenStep(owner({ completed: true }), "replies")).toBe(true);
  });
  it("keeps teammates out of the owner's settings", () => {
    const suggester = owner({ role: "suggester", completed: true });
    expect(canOpenStep(suggester, "business")).toBe(false);
    expect(canOpenStep(suggester, "replies")).toBe(false);
    expect(canOpenStep(suggester, "done")).toBe(true);
  });
});
