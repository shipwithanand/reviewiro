import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, SignUpAside } from "@/components/auth/AuthShell";
import { EmailLinkForm } from "@/components/auth/EmailLinkForm";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { redirectIfSignedIn } from "@/lib/auth/redirect-if-signed-in";

export const metadata: Metadata = { title: "Start your free trial", robots: { index: false } };

export default async function SignUpPage() {
  await redirectIfSignedIn();

  return (
    <AuthShell
      aside={<SignUpAside />}
      topRight={
        <span className="muted">
          Have an account? <Link href="/sign-in">Sign in</Link>
        </span>
      }
    >
      <EmailLinkForm
        mode="sign-up"
        before={
          <>
            <h1>Start your 14-day free trial</h1>
            <p className="lead">No credit card. Set up in about 2 minutes.</p>
            <div className="stack">
              <GoogleButton label="Sign up with Google" />
              <p className="auth-small">Tip: use the Google account that manages your business profile.</p>
              <div className="divider">or with email</div>
            </div>
          </>
        }
        after={
          <p className="auth-small">
            By continuing you agree to our <Link href="/terms">Terms</Link> and{" "}
            <Link href="/privacy">Privacy Policy</Link>. Reviewiro never posts without your approval.
          </p>
        }
      />
    </AuthShell>
  );
}
