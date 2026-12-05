import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/site";

function initials(name: string): string {
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Header for the signed-in app: Reviews, Settings, Help, and who's signed in. */
export function AppShell({
  businessName,
  userName,
  isOwner,
  children,
}: {
  businessName: string;
  userName: string;
  isOwner: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <header className="app-top">
        <div className="app-top-row">
          <Link href="/inbox" aria-label="Reviewiro inbox" className="app-logo">
            <Logo />
          </Link>
          <nav className="app-nav" aria-label="Main">
            <Link href="/inbox" aria-current="page">
              Reviews
            </Link>
            {isOwner && <Link href="/onboarding/replies">Settings</Link>}
            <a href={`mailto:${site.emails.support}`}>Help</a>
          </nav>
          <div className="app-who">
            <span className="app-biz">{businessName}</span>
            <span className="avatar" title={userName} aria-hidden="true">
              {initials(userName)}
            </span>
            <form action="/auth/sign-out" method="post">
              <button type="submit" className="linkish app-signout">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="app-main">{children}</main>
    </>
  );
}
