import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@reviewiro/db";
import { readSupabasePublicEnv, readSupabaseSecretKey } from "./env";

/**
 * Supabase as the signed-in user. Reads go through row-level security, so
 * this client only ever sees the user's own organization.
 */
export async function createSupabaseServerClient() {
  const env = readSupabasePublicEnv();
  if (!env) throw new Error("Supabase is not set up: fill in NEXT_PUBLIC_SUPABASE_URL and the publishable key.");
  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components can't set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Supabase with the secret key, for writes. It skips row-level security, so
 * every caller must check who the user is and what they may change first.
 */
export function createSupabaseAdminClient() {
  const env = readSupabasePublicEnv();
  const secretKey = readSupabaseSecretKey();
  if (!env || !secretKey) throw new Error("Supabase is not set up: fill in the URL and SUPABASE_SECRET_KEY.");
  return createClient<Database>(env.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
