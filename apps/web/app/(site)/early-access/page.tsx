import type { Metadata } from "next";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Get early access",
  description: "Join the Reviewiro waitlist. We're opening to a small group of local businesses first.",
  alternates: { canonical: "/early-access" },
};

const perks = [
  { title: "A spot in the first group", body: "We’re opening to a small group of local businesses first, a few at a time." },
  { title: "Set up with a real person", body: "We’ll help you connect Google and pick the right rules for your business." },
  { title: "Your ideas shape it", body: "Tell us what you need. Early owners decide what we build next." },
];

export default function EarlyAccessPage() {
  return (
    <main>
      <div className="page-top">
        <div className="container page-hero">
          <p className="label">Early access</p>
          <h1 style={{ marginTop: 8 }}>Be first to reply warmly and reveal nothing.</h1>
          <p>Leave your email and we’ll let you know as soon as your spot opens. It takes ten seconds.</p>
        </div>
      </div>
      <section style={{ paddingTop: 32 }}>
        <div className="container early-grid">
          <div className="card early-form-card">
            <WaitlistForm source="early-access" />
          </div>
          <ul className="early-perks">
            {perks.map((p) => (
              <li key={p.title}>
                <span className="early-dot" aria-hidden="true" />
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
