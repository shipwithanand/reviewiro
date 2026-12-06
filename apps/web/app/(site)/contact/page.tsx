import type { Metadata } from "next";
import type { ReactNode } from "react";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Reviewiro team.",
  alternates: { canonical: "/contact" },
};

const channels: { title: string; body: string; email: string; icon: ReactNode }[] = [
  {
    title: "Say hello",
    body: "Questions about Reviewiro, early access or partnerships.",
    email: site.emails.hello,
    icon: <path d="M9 11h30v21H22l-8 7v-7H9zM17 21.5h.1M24 21.5h.1M31 21.5h.1" />,
  },
  {
    title: "Get help",
    body: "Already using Reviewiro and something isn’t right? We’ll sort it out.",
    email: site.emails.support,
    icon: <path d="M24 8a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM19 20a5 5 0 1 1 7 4.6c-1.5.8-2 1.7-2 3.4M24 33.5h.1" />,
  },
  {
    title: "Privacy",
    body: "Questions about your data, or a request to see or delete it.",
    email: site.emails.privacy,
    icon: <path d="M11 22h26v18H11zM16 22v-5a8 8 0 0 1 16 0v5M24 29v4" />,
  },
];

export default function ContactPage() {
  return (
    <main>
      <div className="page-top">
        <div className="container page-hero contact-hero">
          <div>
            <p className="label">Contact</p>
            <h1 style={{ marginTop: 8 }}>We’re real people, and we reply.</h1>
            <p>Email us any time. We usually answer within one business day.</p>
          </div>
          <svg className="envelope" viewBox="0 0 280 220" aria-hidden="true">
            <path d="M20 100 140 20l120 80v100H20z" fill="#1F7A60" />
            <g className="letter">
              <rect x="50" y="34" width="180" height="150" rx="10" fill="#fff" />
              <path d="M74 64h76M74 86h132M74 108h110" stroke="#E7E3DC" strokeWidth="10" strokeLinecap="round" />
              <circle cx="200" cy="62" r="9" fill="#5FD3B4" />
            </g>
            <path d="M20 100l120 70 120-70v100a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10z" fill="#5FD3B4" />
          </svg>
        </div>
      </div>
      <section style={{ paddingTop: 56 }}>
        <div className="container contact-grid">
          {channels.map((c) => (
            <div className="card" key={c.title}>
              <svg className="contact-icon" viewBox="0 0 48 48" aria-hidden="true">
                {c.icon}
              </svg>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              <a className="email" href={`mailto:${c.email}`}>
                {c.email}
              </a>
            </div>
          ))}
        </div>
        <div className="container" style={{ marginTop: 24 }}>
          <p className="muted">
            {site.legal.entityName} · {site.legal.mailingAddress}
          </p>
        </div>
      </section>
    </main>
  );
}
