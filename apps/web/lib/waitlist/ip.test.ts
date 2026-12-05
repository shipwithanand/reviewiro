import { describe, expect, it } from "vitest";
import { clientIp, hashIp } from "./ip";

const headers = (h: Record<string, string>) => new Headers(h);

describe("the visitor's address", () => {
  it("takes the first address the proxy passes on", () => {
    expect(clientIp(headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(headers({ "x-real-ip": "203.0.113.8" }))).toBe("203.0.113.8");
    expect(clientIp(headers({}))).toBeNull();
  });

  it("is stored only as a hash that depends on the secret", () => {
    const hash = hashIp("203.0.113.7", "secret-1");
    expect(hash).toMatch(/^[0-9a-f]{32}$/);
    expect(hash).not.toContain("203");
    expect(hashIp("203.0.113.7", "secret-1")).toBe(hash);
    expect(hashIp("203.0.113.7", "secret-2")).not.toBe(hash);
    expect(hashIp(null, "secret-1")).toBeNull();
  });
});
