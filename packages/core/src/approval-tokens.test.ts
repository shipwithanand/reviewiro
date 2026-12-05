import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  APPROVAL_TOKEN_TTL_MS,
  approvalLinkUrl,
  approvalSecretFromEnv,
  createApprovalToken,
  hashApprovalToken,
  toByteaHex,
  verifyApprovalToken,
} from "./approval-tokens";

const secret = "test-secret-that-is-at-least-32-characters-long";
const approvalId = "7a1c2a4e-0000-4000-8000-000000000001";
const memberId = "7a1c2a4e-0000-4000-8000-000000000002";
const now = new Date("2026-12-05T12:00:00.000Z");
const HOUR = 60 * 60 * 1000;

const make = (extra: Partial<Parameters<typeof createApprovalToken>[0]> = {}) =>
  createApprovalToken({ approvalId, memberId, secret, now, ...extra });

/** Changes one character of a string, keeping it valid base64url. */
function flip(value: string, index: number): string {
  const c = value[index]!;
  return value.slice(0, index) + (c === "A" ? "B" : "A") + value.slice(index + 1);
}

describe("approval tokens", () => {
  it("round-trips a fresh token", () => {
    const { token, tokenHash, expiresAt } = make();
    const result = verifyApprovalToken(token, { secret, now });
    expect(result).toEqual({ ok: true, approvalId, memberId, expiresAt, tokenHash });
  });

  it("expires 24 hours after it was made, in whole seconds", () => {
    const { expiresAt } = createApprovalToken({ approvalId, memberId, secret, now: new Date("2026-12-05T12:00:00.750Z") });
    expect(expiresAt.toISOString()).toBe("2026-12-06T12:00:00.000Z");
  });

  it("works up to the last moment and not after", () => {
    const { token, expiresAt } = make();
    expect(verifyApprovalToken(token, { secret, now: new Date(expiresAt.getTime() - 1) }).ok).toBe(true);
    expect(verifyApprovalToken(token, { secret, now: expiresAt })).toEqual({ ok: false, reason: "expired" });
    expect(verifyApprovalToken(token, { secret, now: new Date(now.getTime() + 25 * HOUR) })).toEqual({
      ok: false,
      reason: "expired",
    });
  });

  it("can be shorter than 24 hours but never longer", () => {
    const short = make({ ttlMs: HOUR });
    expect(short.expiresAt.getTime() - now.getTime()).toBe(HOUR);
    expect(() => make({ ttlMs: APPROVAL_TOKEN_TTL_MS + 1000 })).toThrow(/within 24 hours/);
    expect(() => make({ ttlMs: 0 })).toThrow(/within 24 hours/);
  });

  it("rejects a token with a changed payload", () => {
    const { token } = make();
    const [body, signature] = token.split(".") as [string, string];
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    payload.a = "someone-elses-approval";
    const forged = `${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${signature}`;
    expect(verifyApprovalToken(forged, { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects a token with a later expiry written in", () => {
    const { token } = make();
    const [body, signature] = token.split(".") as [string, string];
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    payload.e += 7 * 24 * 3600;
    const forged = `${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${signature}`;
    expect(verifyApprovalToken(forged, { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects a changed signature", () => {
    const { token } = make();
    const dot = token.indexOf(".");
    expect(verifyApprovalToken(flip(token, dot + 3), { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
    expect(verifyApprovalToken(flip(token, 5), { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects a token signed with another secret", () => {
    const { token } = make({ secret: "another-secret-that-is-at-least-32-chars" });
    expect(verifyApprovalToken(token, { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects malformed tokens without throwing", () => {
    const { token } = make();
    for (const bad of ["", "abc", "a.b.c", token.slice(0, token.indexOf(".")), `${token}=`, "has space.x", ".x", "x."]) {
      expect(verifyApprovalToken(bad, { secret, now })).toEqual({ ok: false, reason: "malformed" });
    }
  });

  it("rejects a correctly signed payload that isn't ours", () => {
    // Signed with the right secret but missing fields: still not trusted.
    const { token } = make();
    const [, signature] = token.split(".");
    expect(verifyApprovalToken(`e30.${signature}`, { secret, now })).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("makes a different token every time, even for the same approval", () => {
    const a = make();
    const b = make();
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash.equals(b.tokenHash)).toBe(false);
  });

  it("stores only the sha256 of the token (32 bytes, as the database expects)", () => {
    const { token, tokenHash } = make();
    expect(tokenHash.length).toBe(32);
    expect(tokenHash.equals(createHash("sha256").update(token).digest())).toBe(true);
    expect(hashApprovalToken(token).equals(tokenHash)).toBe(true);
    expect(toByteaHex(tokenHash)).toMatch(/^\\x[0-9a-f]{64}$/);
  });

  it("puts nothing secret in the token itself", () => {
    const { token } = make();
    const payload = JSON.parse(Buffer.from(token.split(".")[0]!, "base64url").toString());
    expect(Object.keys(payload).sort()).toEqual(["a", "e", "m", "n", "v"]);
  });

  it("refuses short or missing secrets", () => {
    expect(() => make({ secret: "short" })).toThrow(/at least 32 characters/);
    expect(() => verifyApprovalToken("a.b", { secret: "" })).toThrow(/at least 32 characters/);
    expect(() => approvalSecretFromEnv({})).toThrow(/APPROVAL_LINK_SECRET/);
    expect(approvalSecretFromEnv({ APPROVAL_LINK_SECRET: secret })).toBe(secret);
  });

  it("needs an approval and a member", () => {
    expect(() => make({ approvalId: "" })).toThrow(/approval id/);
    expect(() => make({ memberId: "" })).toThrow(/member id/);
  });

  it("builds a link that carries the token unchanged", () => {
    const { token } = make();
    const url = approvalLinkUrl("https://app.reviewiro.com", token);
    expect(url).toBe(`https://app.reviewiro.com/approve/${token}`);
    expect(decodeURIComponent(new URL(url).pathname.split("/").pop()!)).toBe(token);
  });
});
