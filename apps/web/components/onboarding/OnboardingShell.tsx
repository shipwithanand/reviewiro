import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/site";

/**
 * Header and progress bar for setup. Three parts: your business, your
 * replies, and connecting Google, which comes once Google approves
 * Reviewiro's access.
 */
const STEPS = ["Your business", "Your replies", "Connect Google (soon)"];

export function OnboardingShell({
  step,
  children,
}: {
  /** 1 or 2 while setting up; "done" on the last page. */
  step: 1 | 2 | "done";
  children: ReactNode;
}) {
  const filled = step === "done" ? 2 : step;
  return (
    <>
      <header className="ob-top">
        <div className="container ob-top-row">
          <Link href="/" aria-label="Reviewiro home">
            <Logo />
          </Link>
          <div className="ob-top-right">
            <span>{step === "done" ? "Setup complete" : `Step ${step} of 2`}</span>
            <span className="help">
              · Need help? <a href={`mailto:${site.emails.support}`}>Email us</a>
            </span>
            <form action="/auth/sign-out" method="post">
              <button type="submit" className="linkish">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="ob">
        <div className="container">
          <ol className="ob-progress" aria-label="Setup steps">
            {STEPS.map((label, index) => (
              <li key={label} className={index < filled ? "on" : undefined}>
                {label}
              </li>
            ))}
          </ol>
          {children}
        </div>
      </main>
    </>
  );
}
