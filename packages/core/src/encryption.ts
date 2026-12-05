/**
 * Encrypts Google refresh tokens before they reach the database. Server only.
 *
 * AES-256-GCM with a 32-byte key from TOKEN_ENCRYPTION_KEY (base64). GCM
 * also detects tampering: a changed value fails to decrypt instead of giving
 * back garbage.
 *
 * Pass a context (for example the organization id) when encrypting, and the
 * same one when decrypting. Then a value copied into another organization's
 * row won't decrypt there.
 *
 * Stored format: "v1." + base64url(iv) + "." + base64url(ciphertext) + "." + base64url(tag).
 */

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

export function encryptSecret(plaintext: string, key: Buffer, context = ""): string {
  assertKey(key);
  if (!plaintext) throw new Error("Nothing to encrypt.");

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [VERSION, iv, ciphertext, tag].map((part) => (typeof part === "string" ? part : part.toString("base64url"))).join(".");
}

export function decryptSecret(stored: string, key: Buffer, context = ""): string {
  assertKey(key);
  const parts = stored.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error("This doesn't look like a value Reviewiro encrypted.");
  }
  const [, iv, ciphertext, tag] = parts.map((part) => Buffer.from(part, "base64url")) as [Buffer, Buffer, Buffer, Buffer];
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("This doesn't look like a value Reviewiro encrypted.");
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    // Wrong key, wrong context, or the value was changed.
    throw new Error("Couldn't decrypt this value. The key or context is wrong, or the value was changed.");
  }
}

/** Reads TOKEN_ENCRYPTION_KEY (32 random bytes, base64), or throws a clear error. */
export function encryptionKeyFromEnv(env: Record<string, string | undefined> = process.env): Buffer {
  const key = Buffer.from(env.TOKEN_ENCRYPTION_KEY ?? "", "base64");
  assertKey(key);
  return key;
}

function assertKey(key: Buffer): void {
  if (!Buffer.isBuffer(key) || key.length !== KEY_BYTES) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be 32 random bytes, base64. Generate one with: openssl rand -base64 32");
  }
}
