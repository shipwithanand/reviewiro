import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Reviewiro team.",
};

const channels = [
  {
    title: "Say hello",
    body: "Questions about Reviewiro, early access or partnerships.",
    email: site.emails.hello,
  },
  {
    title: "Get help",
    body: "Already using Reviewiro and something isn’t right? We’ll sort it out.",
    email: site.emails.support,
  },
  {
    title: "Privacy",
    body: "Questions about your data, or a request to see or delete it.",
    email: site.emails.privacy,
  },
];

export default function ContactPage() {
  return (
    <main>
      <div className="container page-hero">
        <p className="label">Contact</p>
        <h1 style={{ marginTop: 8 }}>We’re real people, and we reply.</h1>
        <p>Email us any time. We usually answer within one business day.</p>
      </div>
      <section style={{ paddingTop: 16 }}>
        <div className="container contact-grid">
          {channels.map((c) => (
            <div className="card" key={c.title}>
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
