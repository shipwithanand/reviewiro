import { describe, expect, it } from "vitest";
import { appUrl, readSupabasePublicEnv, readSupabaseSecretKey } from "./env";

describe("Supabase settings", () => {
  it("is off until the URL and key are filled in", () => {
    expect(readSupabasePublicEnv({})).toBeNull();
    expect(readSupabasePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" })).toBeNull();
  });
  it("takes the new publishable key or the older anon key", () => {
    expect(
      readSupabasePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_1" }),
    ).toEqual({ url: "https://x.supabase.co", publishableKey: "sb_publishable_1" });
    expect(
      readSupabasePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" }),
    ).toEqual({ url: "https://x.supabase.co", publishableKey: "anon" });
  });
  it("takes the new secret key or the older service role key", () => {
    expect(readSupabaseSecretKey({ SUPABASE_SECRET_KEY: "sb_secret_1" })).toBe("sb_secret_1");
    expect(readSupabaseSecretKey({ SUPABASE_SERVICE_ROLE_KEY: "service" })).toBe("service");
    expect(readSupabaseSecretKey({ SUPABASE_SECRET_KEY: " " })).toBeNull();
  });
  it("drops a trailing slash from the app address", () => {
    expect(appUrl({ APP_URL: "https://app.reviewiro.com/" })).toBe("https://app.reviewiro.com");
    expect(appUrl({})).toBe("http://localhost:3000");
  });
});
