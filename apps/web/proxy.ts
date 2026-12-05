import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { readSupabasePublicEnv } from "@/lib/supabase/env";
import { readHosts, routeForHost } from "@/lib/hosts/route";
import { site } from "@/lib/site";

/** Pages where the Supabase session is refreshed before rendering. */
const SESSION_PATHS = ["/onboarding", "/inbox", "/settings", "/help", "/sign-in", "/sign-up"];

/**
 * Runs before every page:
 * 1. Sends each page to its address: marketing on reviewiro.com, the product
 *    on app.reviewiro.com (see lib/hosts/route.ts). Off until APP_URL is set
 *    to a different host than the site.
 * 2. Keeps the Supabase session fresh on app pages. Server Components can read
 *    cookies but not write them, so an expired access token is refreshed here.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const route = routeForHost(readHosts(site.url, process.env.APP_URL), host, pathname, search);

  if (route.kind === "redirect") return NextResponse.redirect(route.url, 308);
  if (route.kind === "app" && pathname === "/robots.txt") {
    return new NextResponse("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
  }

  let response = NextResponse.next({ request });
  const needsSession = SESSION_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const env = readSupabasePublicEnv();

  if (needsSession && env) {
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
  }

  // The product address stays out of search results.
  if (route.kind === "app") response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Every page, but not static build files or images.
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$).*)"],
};
