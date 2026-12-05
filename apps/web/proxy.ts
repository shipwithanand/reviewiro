import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { readSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Keeps the Supabase session fresh on app pages. Server Components can read
 * cookies but not write them, so an expired access token is refreshed here,
 * before the page renders. The marketing pages are left alone.
 */
export async function proxy(request: NextRequest) {
  const env = readSupabasePublicEnv();
  let response = NextResponse.next({ request });
  if (!env) return response;

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Don't add code between createServerClient and getUser(): it is what refreshes the session.
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/onboarding/:path*", "/inbox/:path*", "/sign-in", "/sign-up"],
};
