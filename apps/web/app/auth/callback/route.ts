import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth/next-path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Where sign-in links and Google sign-in land.
 *
 * - Google, and the default Supabase email link, send `?code=`. Exchanging it
 *   needs a cookie from the browser that asked, so it only works there.
 * - The Reviewiro email template sends `?token_hash=&type=` instead, which
 *   works on any device: tap the link on your phone even if you asked on a
 *   laptop. See supabase/README.md.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createSupabaseServerClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  return NextResponse.redirect(new URL(ok ? next : "/sign-in?error=link", request.url));
}
