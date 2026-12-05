import { describe, expect, it } from "vitest";
import {
  normalizeEmail,
  signOffProblem,
  normalizePhone,
  parseBusinessForm,
  parseRepliesForm,
  parseSignInForm,
  parseSignUpForm,
} from "./forms";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("email", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Priya@MapleGrove.com ")).toBe("priya@maplegrove.com");
  });
  it.each(["", "priya", "priya@", "@maple.com", "pri ya@maple.com", "priya@maple"])("refuses %j", (raw) => {
    expect(normalizeEmail(raw)).toBeNull();
  });
});

describe("sign-in form", () => {
  it("accepts an email", () => {
    expect(parseSignInForm(form({ email: "a@b.co" }))).toEqual({ ok: true, value: { email: "a@b.co" } });
  });
  it("explains a bad email in plain words", () => {
    const result = parseSignInForm(form({ email: "nope" }));
    expect(result).toEqual({ ok: false, errors: { email: expect.stringContaining("you@yourbusiness.com") } });
  });
});

describe("sign-up form", () => {
  it("needs a name, business name and email", () => {
    const result = parseSignUpForm(form({}));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["businessName", "email", "fullName"]);
  });
  it("trims what it keeps", () => {
    expect(parseSignUpForm(form({ fullName: " Priya Shah ", businessName: " Maple Grove ", email: "P@x.io" }))).toEqual({
      ok: true,
      value: { fullName: "Priya Shah", businessName: "Maple Grove", email: "p@x.io" },
    });
  });
});

describe("business step", () => {
  it("accepts every business type from the database", () => {
    for (const type of ["dental", "medical", "vet", "law", "accounting", "restaurant", "retail", "home_services", "other"]) {
      expect(parseBusinessForm(form({ businessName: "X", businessType: type })).ok).toBe(true);
    }
  });
  it("refuses the old 'services' name and anything made up", () => {
    for (const type of ["services", "spa", "toString", "__proto__", ""]) {
      expect(parseBusinessForm(form({ businessName: "X", businessType: type })).ok).toBe(false);
    }
  });
  it("needs a business name", () => {
    const result = parseBusinessForm(form({ businessName: "   ", businessType: "dental" }));
    expect(result).toEqual({ ok: false, errors: { businessName: expect.any(String) } });
  });
});

describe("phone", () => {
  it.each(["(555) 014-2290", "555-014-2290", "+44 20 7946 0958", "555.014.2290"])("accepts %s", (raw) => {
    expect(normalizePhone(raw)).toBe(raw);
  });
  it.each(["call us", "123", "555-014-2290 ext 4", "https://x.com"])("refuses %s", (raw) => {
    expect(normalizePhone(raw)).toBeNull();
  });
});

describe("replies step", () => {
  const good = { tone: "warm", signOff: "The Maple Grove Dental team", inviteCall: "on", phone: "(555) 014-2290", emailAlerts: "on" };

  it("saves tone, sign-off, phone and alerts", () => {
    expect(parseRepliesForm(form(good), "dental")).toEqual({
      ok: true,
      value: { tone: "warm", signOff: "The Maple Grove Dental team", phone: "(555) 014-2290", emailAlerts: true },
    });
  });

  it("drops a leading dash from the sign-off", () => {
    const result = parseRepliesForm(form({ ...good, signOff: "— The team" }), "dental");
    expect(result.ok && result.value.signOff).toBe("The team");
  });

  it("treats an empty sign-off as none, and unticked alerts as off", () => {
    const { emailAlerts: _, ...rest } = good;
    const result = parseRepliesForm(form({ ...rest, signOff: "" }), "restaurant");
    expect(result.ok && result.value).toMatchObject({ signOff: null, emailAlerts: false });
  });

  it("refuses a tone that doesn't exist", () => {
    expect(parseRepliesForm(form({ ...good, tone: "sarcastic" }), "dental").ok).toBe(false);
  });

  it("needs a phone number when inviting unhappy reviewers to call", () => {
    const result = parseRepliesForm(form({ ...good, phone: "" }), "dental");
    expect(result).toEqual({ ok: false, errors: { phone: expect.stringContaining("untick") } });
  });

  it("keeps no phone when the box is unticked", () => {
    const { inviteCall: _, ...rest } = good;
    const result = parseRepliesForm(form(rest), "dental");
    expect(result.ok && result.value.phone).toBeNull();
  });

  it("runs the sign-off through checkReply, since it ends every reply", () => {
    const promo = parseRepliesForm(form({ ...good, signOff: "20% off your next visit!" }), "restaurant");
    expect(promo).toEqual({ ok: false, errors: { signOff: expect.stringContaining("can't be used") } });

    const link = parseRepliesForm(form({ ...good, signOff: "maplegrove.com/book" }), "dental");
    expect(link.ok).toBe(false);

    const otherNumber = parseRepliesForm(form({ ...good, signOff: "Text us at 555-999-1234" }), "retail");
    expect(otherNumber.ok).toBe(false);
  });
});

describe("signOffProblem", () => {
  it("is fine with an empty sign-off", () => {
    expect(signOffProblem(null, "dental", null)).toBeNull();
    expect(signOffProblem("  ", "dental", null)).toBeNull();
  });

  it("depends on the kind of business, so a change of type can break an old sign-off", () => {
    expect(signOffProblem("See you at your next visit!", "restaurant", null)).toBeNull();
    expect(signOffProblem("See you at your next visit!", "dental", null)).toMatch(/patient details/);
  });
});

