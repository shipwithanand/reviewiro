import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

export type AppSection = "reviews" | "settings" | "help";

const SECTIONS: { id: AppSection; label: string; href: string }[] = [
  { id: "reviews", label: "Reviews", href: "/inbox" },
  { id: "settings", label: "Settings", href: "/settings" },
  { id: "help", label: "Help", href: "/help" },
];

function initials(name: string): string {
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Header for the signed-in app: Reviews, Settings, Help, and who's signed in. */
export function AppShell({
  businessName,
  userName,
  active = "reviews",
  children,
}: {
  businessName: string;
  userName: string;
  active?: AppSection;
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
            {SECTIONS.map((section) => (
              <Link key={section.id} href={section.href} aria-current={section.id === active ? "page" : undefined}>
                {section.label}
              </Link>
            ))}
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
