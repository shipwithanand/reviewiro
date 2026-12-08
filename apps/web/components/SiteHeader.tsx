import Link from "next/link";
import { Logo } from "./Logo";
import { earlyAccessHref } from "@/lib/site";

const links = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/check-up", label: "Free check-up" },
  { href: "/reply-generator", label: "Reply generator" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container header-row">
        <Link href="/" aria-label="Reviewiro home">
          <Logo />
        </Link>
        <nav className="header-nav" aria-label="Main">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link className="header-signin" href="/sign-in">
            Sign in
          </Link>
          <a className="btn btn-primary btn-sm" href={earlyAccessHref}>
            Get early access
          </a>
        </div>
      </div>
    </header>
  );
}
