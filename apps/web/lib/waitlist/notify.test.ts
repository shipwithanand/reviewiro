import { describe, expect, it } from "vitest";
import { waitlistNotice } from "./notify";

describe("the new sign-up note", () => {
  it("lists what the person told us, safely escaped", () => {
    const email = waitlistNotice("hello@reviewiro.test", {
      email: "owner@maplegrove.test",
      businessName: "Maple <Grove> Dental",
      businessType: "dental",
      source: "home",
    });
    expect(email.to).toBe("hello@reviewiro.test");
    expect(email.subject).toBe("New early-access sign-up: Maple <Grove> Dental");
    expect(email.text).toContain("Type: Dental");
    expect(email.html).toContain("Maple &lt;Grove&gt; Dental");
    expect(email.html).not.toContain("<Grove>");
  });

  it("says when details weren't given", () => {
    const email = waitlistNotice("hello@reviewiro.test", {
      email: "a@b.test",
      businessName: null,
      businessType: null,
      source: "early-access",
    });
    expect(email.subject).toBe("New early-access sign-up: a@b.test");
    expect(email.text).toContain("Business: Not given");
  });
});
