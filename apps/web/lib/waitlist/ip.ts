import { createHash } from "node:crypto";

type HeaderReader = { get(name: string): string | null };

/** The visitor's address, as Vercel (or any proxy) passes it on. */
export function clientIp(headers: HeaderReader): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || null;
}

/**
 * A one-way hash of the address, so rate limiting works without storing
 * anyone's IP. The secret makes it hard to reverse by trying every address.
 */
export function hashIp(ip: string | null, secret: string): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`waitlist:${secret}:${ip}`).digest("hex").slice(0, 32);
}
