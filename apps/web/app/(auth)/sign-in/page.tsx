import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, SignInAside } from "@/components/auth/AuthShell";
import { EmailLinkForm } from "@/components/auth/EmailLinkForm";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { signInErrorMessage } from "@/lib/auth/messages";
import { redirectIfSignedIn } from "@/lib/auth/redirect-if-signed-in";
import { earlyAccessHref } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await redirectIfSignedIn();
  const error = signInErrorMessage((await searchParams).error);

  return (
    <AuthShell aside={<SignInAside />}>
      <EmailLinkForm
        mode="sign-in"
        before={
          <>
            <h1>Welcome back</h1>
            <p className="lead">Sign in to reply to your reviews.</p>
            {error && (
              <p className="form-message" role="alert">
                {error}
              </p>
            )}
            <div className="stack">
              <GoogleButton label="Continue with Google" />
              <div className="divider">or with email</div>
            </div>
          </>
        }
        after={
          <p className="auth-switch">
            New to Reviewiro? <Link href={earlyAccessHref}>Get early access</Link>
          </p>
        }
      />
    </AuthShell>
  );
}
