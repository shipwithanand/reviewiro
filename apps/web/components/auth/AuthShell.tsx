import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** Split screen: the form on the left, a short reminder of what Reviewiro does on the right. */
export function AuthShell({
  topRight,
  aside,
  children,
}: {
  topRight?: ReactNode;
  aside: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="auth">
      <main className="auth-main">
        <div className="auth-top">
          <Link href="/" aria-label="Reviewiro home">
            <Logo />
          </Link>
          {topRight}
        </div>
        <div className="auth-form">{children}</div>
        <p className="auth-foot">
          © Reviewiro · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
        </p>
      </main>
      {aside}
    </div>
  );
}

export function SignInAside() {
  return (
    <aside className="auth-aside auth-aside-dark">
      <div>
        <h2>
          Reply warmly.
          <br />
          Reveal nothing.
        </h2>
        <p className="sub">
          Every new Google review arrives with a safe draft in your voice. Tap Approve and it&apos;s posted as your
          business.
        </p>
        <div className="card">
          <div className="review-top">
            <strong>Sarah M.</strong> <span className="stars">★★★★★</span>
            <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>
              2 hours ago
            </span>
          </div>
          <p style={{ marginTop: 8, fontSize: 14, lineHeight: "21px" }}>
            “Dr. Patel was so gentle with my crown replacement. Highly recommend!”
          </p>
          <p className="review-reply">
            Thank you so much for sharing this! Our team works hard to make everyone feel calm and comfortable.
          </p>
          <div className="tags">
            <span className="tag tag-safe">✓ Privacy-safe</span>
            <span className="tag tag-plain">Dental rules</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

const benefits = [
  { title: "A safe draft for every review", body: "Written in your voice, following your industry's privacy rules." },
  { title: "Approve from email", body: "No app to learn. About 10 seconds per review." },
  { title: "We confirm it's live", body: "If Google holds a reply back, we tell you and suggest a fix." },
  { title: "Nothing posts without you", body: "Reviewiro never replies on its own." },
];

export function SignUpAside() {
  return (
    <aside className="auth-aside auth-aside-light">
      <div>
        <h2>What you get from day one</h2>
        <ul className="benefits">
          {benefits.map((item) => (
            <li key={item.title}>
              <span className="check">✓</span>
              <div>
                <strong>{item.title}</strong>
                <span className="muted">{item.body}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
