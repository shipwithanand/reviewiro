import { describe, expect, it } from "vitest";
import { ROLE_LIST, roleLabel } from "./roles";

describe("roles", () => {
  it("describes each role in plain words", () => {
    expect(roleLabel("owner")).toBe("Owner · Changes settings, approves and edits replies.");
    expect(roleLabel("suggester")).toMatch(/^Can suggest/);
  });

  it("lists every role once, owner first", () => {
    expect(ROLE_LIST.map((r) => r.role)).toEqual(["owner", "approver", "suggester"]);
  });
});
