/**
 * Signed one-tap approval links. Server only.
 *
 * A token says "approval X, sent to member Y, good until Z" and is signed
 * with HMAC-SHA256 using APPROVAL_LINK_SECRET, so it can't be forged or
 * changed. The database stores only sha256(token) in approval_tokens, and
 * consume_approval_token() makes it single use. Checking the signature here
 * and using it up there are separate steps on purpose:
 *
 *   1. Opening the link (GET) calls verifyApprovalToken(). It checks the
 *      signature and expiry without using the token up, so an email
 *      scanner that "clicks" every link can't approve anything.
 *   2. Tapping Approve (POST) verifies again, then calls
 *      consume_approval_token(hash). Only one caller ever gets the row back.
 *
 * Token format: base64url(payload JSON) + "." + base64url(signature).
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Links last at most 24 hours. The database refuses longer ones too. */
export const APPROVAL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/** At least 32 characters. Generate one with: openssl rand -base64 32 */
export const MIN_SECRET_LENGTH = 32;

// Mixed into every signature, so a signature made for something else can't be reused here.
const PURPOSE = "reviewiro.approval-link.v1";

interface Payload {
  v: 1;
  /** approvals.id */
  a: string;
  /** members.id: who the link was sent to */
  m: string;
  /** Expiry, in whole seconds since 1970. */
  e: number;
  /** Random, so two links for the same approval never match. */
  n: string;
}

export interface CreateApprovalTokenOptions {
  approvalId: string;
  memberId: string;
  secret: string;
  /** Defaults to now. */
  now?: Date;
  /** Defaults to, and can't be more than, 24 hours. */
  ttlMs?: number;
}

export interface ApprovalToken {
  /** Goes in the link. Never store it. */
  token: string;
  /** sha256 of the token, for approval_tokens.token_hash. */
  tokenHash: Buffer;
  /** For approval_tokens.expires_at. Same moment the token carries. */
  expiresAt: Date;
}

export function createApprovalToken(options: CreateApprovalTokenOptions): ApprovalToken {
  assertSecret(options.secret);
  if (!options.approvalId || !options.memberId) {
    throw new Error("An approval link needs an approval id and a member id.");
  }
  const ttl = options.ttlMs ?? APPROVAL_TOKEN_TTL_MS;
  if (!(ttl > 0 && ttl <= APPROVAL_TOKEN_TTL_MS)) {
    throw new Error("An approval link must expire within 24 hours.");
  }

  const now = options.now ?? new Date();
  // Rounded down to whole seconds, so the database and the token agree exactly.
  const expiresSeconds = Math.floor((now.getTime() + ttl) / 1000);
  const payload: Payload = {
    v: 1,
    a: options.approvalId,
    m: options.memberId,
    e: expiresSeconds,
    n: randomBytes(16).toString("base64url"),
  };

  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${body}.${sign(body, options.secret).toString("base64url")}`;
  return { token, tokenHash: hashApprovalToken(token), expiresAt: new Date(expiresSeconds * 1000) };
}

export type VerifyApprovalTokenResult =
  | {
      ok: true;
      approvalId: string;
      memberId: string;
      expiresAt: Date;
      /** Pass to consume_approval_token(). */
      tokenHash: Buffer;
    }
  | {
      ok: false;
      /**
       * malformed: not a token we made (cut off, mangled).
       * bad-signature: changed or forged.
       * expired: more than 24 hours old. Show the "open your inbox" page.
       */
      reason: "malformed" | "bad-signature" | "expired";
    };

export function verifyApprovalToken(
  token: string,
  options: { secret: string; now?: Date },
): VerifyApprovalTokenResult {
  assertSecret(options.secret);

  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 2 || !isBase64Url(parts[0]!) || !isBase64Url(parts[1]!)) {
    return { ok: false, reason: "malformed" };
  }
  const [body, signature] = parts as [string, string];

  // Signature first: nothing in an unsigned payload is trusted.
  const expected = sign(body, options.secret);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "bad-signature" };
  }

  const payload = parsePayload(body);
  if (!payload) return { ok: false, reason: "malformed" };

  const now = options.now ?? new Date();
  const expiresAt = new Date(payload.e * 1000);
  if (now.getTime() >= expiresAt.getTime()) return { ok: false, reason: "expired" };

  return { ok: true, approvalId: payload.a, memberId: payload.m, expiresAt, tokenHash: hashApprovalToken(token) };
}

/** sha256 of the whole token. This, not the token, goes in the database. */
export function hashApprovalToken(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

/** A bytea value in the text form Supabase (PostgREST) expects: "\x" + hex. */
export function toByteaHex(value: Buffer): string {
  return `\\x${value.toString("hex")}`;
}

/** The link to put in the email: {APP_URL}/approve/{token}. */
export function approvalLinkUrl(appUrl: string, token: string): string {
  return new URL(`/approve/${token}`, appUrl).toString();
}

/** Reads APPROVAL_LINK_SECRET, or throws a clear error when it's missing or short. */
export function approvalSecretFromEnv(env: Record<string, string | undefined> = process.env): string {
  const secret = env.APPROVAL_LINK_SECRET ?? "";
  assertSecret(secret);
  return secret;
}

// ---------------------------------------------------------------- helpers

function sign(body: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${PURPOSE}.${body}`).digest();
}

function assertSecret(secret: string): void {
  if (typeof secret !== "string" || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `APPROVAL_LINK_SECRET must be at least ${MIN_SECRET_LENGTH} characters. Generate one with: openssl rand -base64 32`,
    );
  }
}

function isBase64Url(value: string): boolean {
  return value.length > 0 && /^[A-Za-z0-9_-]+$/.test(value);
}

function parsePayload(body: string): Payload | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof value !== "object" || value === null) return null;
    const p = value as Record<string, unknown>;
    if (p.v !== 1) return null;
    if (typeof p.a !== "string" || !p.a) return null;
    if (typeof p.m !== "string" || !p.m) return null;
    if (typeof p.e !== "number" || !Number.isInteger(p.e)) return null;
    if (typeof p.n !== "string") return null;
    return { v: 1, a: p.a, m: p.m, e: p.e, n: p.n };
  } catch {
    return null;
  }
}
