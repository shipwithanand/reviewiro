import Link from "next/link";
import { Logo } from "./Logo";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="muted footer-tag">{site.tagline}</p>
        </div>
        <div>
          <h4>Product</h4>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/check-up">Free Google profile check-up</Link>
          <Link href="/reply-generator">Free review reply generator</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
        </div>
      </div>
      <div className="container footer-base muted">
        © 2026 {site.legal.entityName}. Reviewiro is not affiliated with Google. Google is a trademark of Google LLC.
      </div>
    </footer>
  );
}
