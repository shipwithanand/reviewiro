import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, encryptionKeyFromEnv } from "./encryption";

const key = randomBytes(32);
const refreshToken = "1//0gExampleGoogleRefreshToken-abc_123";
const orgId = "org-1";

describe("refresh token encryption", () => {
  it("round-trips", () => {
    const stored = encryptSecret(refreshToken, key, orgId);
    expect(decryptSecret(stored, key, orgId)).toBe(refreshToken);
  });

  it("never stores the token in plain text, and passes the database's check", () => {
    const stored = encryptSecret(refreshToken, key, orgId);
    expect(stored).not.toContain(refreshToken);
    expect(stored).not.toMatch(/^1\/\//);
    expect(stored).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  it("gives a different value each time", () => {
    expect(encryptSecret(refreshToken, key)).not.toBe(encryptSecret(refreshToken, key));
  });

  it("fails with the wrong key", () => {
    const stored = encryptSecret(refreshToken, key, orgId);
    expect(() => decryptSecret(stored, randomBytes(32), orgId)).toThrow(/Couldn't decrypt/);
  });

  it("fails when copied to another organization", () => {
    const stored = encryptSecret(refreshToken, key, orgId);
    expect(() => decryptSecret(stored, key, "org-2")).toThrow(/Couldn't decrypt/);
  });

  it("fails when the value was changed", () => {
    const stored = encryptSecret(refreshToken, key, orgId);
    const parts = stored.split(".");
    const ciphertext = Buffer.from(parts[2]!, "base64url");
    ciphertext[0] = ciphertext[0]! ^ 1;
    parts[2] = ciphertext.toString("base64url");
    expect(() => decryptSecret(parts.join("."), key, orgId)).toThrow(/Couldn't decrypt/);
  });

  it("rejects values it didn't make", () => {
    expect(() => decryptSecret(refreshToken, key)).toThrow(/doesn't look like/);
    expect(() => decryptSecret("v2.a.b.c", key)).toThrow(/doesn't look like/);
    expect(() => decryptSecret("v1.a.b.c", key)).toThrow(/doesn't look like/);
  });

  it("needs a 32-byte key", () => {
    expect(() => encryptSecret(refreshToken, randomBytes(16))).toThrow(/32 random bytes/);
    expect(() => encryptionKeyFromEnv({})).toThrow(/TOKEN_ENCRYPTION_KEY/);
    expect(() => encryptionKeyFromEnv({ TOKEN_ENCRYPTION_KEY: "too-short" })).toThrow(/TOKEN_ENCRYPTION_KEY/);
    expect(encryptionKeyFromEnv({ TOKEN_ENCRYPTION_KEY: key.toString("base64") }).equals(key)).toBe(true);
  });

  it("refuses to encrypt nothing", () => {
    expect(() => encryptSecret("", key)).toThrow(/Nothing to encrypt/);
  });
});
