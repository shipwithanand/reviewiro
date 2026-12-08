import { describe, expect, it } from "vitest";
import { parseWaitlistForm } from "./form";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

describe("the early-access form", () => {
  it("needs only an email", () => {
    expect(parseWaitlistForm(form({ email: "  Owner@MapleGrove.test ", source: "home" }))).toEqual({
      ok: true,
      value: { email: "owner@maplegrove.test", businessName: null, businessType: null, source: "home", placeId: null, recheckRequested: false },
    });
  });

  it("keeps the business name and type when given", () => {
    const parsed = parseWaitlistForm(
      form({ email: "a@b.test", businessName: "  Maple   Grove Dental ", businessType: "dental", source: "early-access" }),
    );
    expect(parsed).toEqual({
      ok: true,
      value: { email: "a@b.test", businessName: "Maple Grove Dental", businessType: "dental", source: "early-access", placeId: null, recheckRequested: false },
    });
  });

  it("asks for a real email in plain words", () => {
    expect(parseWaitlistForm(form({ email: "not an email" }))).toEqual({
      ok: false,
      errors: { email: "Enter an email address like you@yourbusiness.com." },
    });
    expect(parseWaitlistForm(form({}))).toMatchObject({ ok: false, errors: { email: expect.any(String) } });
  });

  it("refuses a business type that isn't on the list", () => {
    expect(parseWaitlistForm(form({ email: "a@b.test", businessType: "spaceship" }))).toEqual({
      ok: false,
      errors: { businessType: "Pick a business type from the list." },
    });
    expect(parseWaitlistForm(form({ email: "a@b.test", businessType: "toString" }))).toMatchObject({ ok: false });
  });

  it("refuses a very long business name", () => {
    expect(parseWaitlistForm(form({ email: "a@b.test", businessName: "x".repeat(121) }))).toMatchObject({
      ok: false,
      errors: { businessName: "Keep the business name under 120 characters." },
    });
  });

  it("treats a filled-in hidden field as a bot", () => {
    expect(parseWaitlistForm(form({ email: "a@b.test", website: "http://spam.test" }))).toEqual({ ok: true, spam: true });
  });

  it("falls back to the early-access page for an unknown source", () => {
    expect(parseWaitlistForm(form({ email: "a@b.test", source: "elsewhere" }))).toMatchObject({
      value: { source: "early-access" },
    });
  });

  it("keeps the place ID and re-check choice from the check-up, and drops a bad ID", () => {
    expect(
      parseWaitlistForm(form({ email: "a@b.test", source: "check-up", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4", recheck: "yes" })),
    ).toMatchObject({ ok: true, value: { source: "check-up", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4", recheckRequested: true } });
    expect(parseWaitlistForm(form({ email: "a@b.test", placeId: "nope'; drop", recheck: "yes" }))).toMatchObject({
      ok: true,
      value: { placeId: null, recheckRequested: false },
    });
  });
});
