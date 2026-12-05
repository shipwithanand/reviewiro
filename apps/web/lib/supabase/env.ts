/**
 * Supabase settings, read from env vars (see .env.example at the repo root).
 *
 * Until a Supabase project exists these are empty. Pages then show a short
 * "sign-in isn't set up yet" note instead of crashing.
 */

type Env = Record<string, string | undefined>;

export interface SupabasePublicEnv {
  url: string;
  /** The publishable key (sb_publishable_...) or the older anon key. Safe in the browser. */
  publishableKey: string;
}

export function readSupabasePublicEnv(env: Env = process.env): SupabasePublicEnv | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

/** The secret key (sb_secret_...) or the older service_role key. Server only: it skips row-level security. */
export function readSupabaseSecretKey(env: Env = process.env): string | null {
  return (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim() || null;
}

export function isSupabaseConfigured(env: Env = process.env): boolean {
  return readSupabasePublicEnv(env) !== null;
}

/** The app's public address, for sign-in links. */
export function appUrl(env: Env = process.env): string {
  return (env.APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}
