import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { InView } from "@/components/InView";
import { Street } from "@/components/Shop";
import { earlyAccessHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Why we built Reviewiro: replying to reviews should be quick, kind and safe.",
  alternates: { canonical: "/about" },
};

const beliefs: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "A person always says yes",
    body: "Nothing posts until you, or someone you choose, approves it.",
    icon: <path d="m13 25 8 8 15-18" />,
  },
  {
    title: "Rules shouldn’t rely on memory",
    body: "Software checks every reply, so a busy day can’t cause a slip.",
    icon: <path d="M24 8 38 13v11c0 8-6 13-14 17-8-4-14-9-14-17V13zM18 24l5 5 8-9" />,
  },
  {
    title: "Email is enough",
    body: "You have plenty to do already. There’s no new dashboard to learn.",
    icon: <path d="M8 13h32v23H8zM8 14l16 13 16-13" />,
  },
  {
    title: "Your data is yours",
    body: "We use it to run your replies and nothing else.",
    icon: <path d="M11 22h26v18H11zM16 22v-5a8 8 0 0 1 16 0v5M24 29v4" />,
  },
];

const later = [
  { title: "Hear the pattern", body: "Understand what customers keep telling you." },
  { title: "Look good on Google", body: "Keep your Google profile in good shape." },
  { title: "Never miss a call", body: "Follow up when you can’t pick up." },
];

export default function AboutPage() {
  return (
    <main>
      <section className="hero about-hero">
        <div className="container">
          <h1>Replying to reviews should be quick, kind and safe.</h1>
          <p className="hero-sub">
            Reviewiro is a small, independent software company building tools for local businesses.
          </p>
          <Street kinds={["salon", "cafe", "dental", "shop", "vet", "law"]} />
        </div>
      </section>

      <section>
        <InView className="container story">
          <div>
            <h2>It starts with a reply typed between appointments.</h2>
            <p>
              Replies matter. People read them, and Google notices businesses that respond. But owners are
              busy, so the reply gets written on a phone, in a spare minute.
            </p>
            <p>
              For a dental office or a clinic, that quick reply carries real risk. A friendly “glad your root
              canal went well” tells everyone that someone is a patient, and what they came in for. Practices
              have paid federal penalties for exactly that.
            </p>
            <p className="story-point">We built Reviewiro so the safe reply is also the easy one.</p>
          </div>
          <div className="story-art" aria-hidden="true">
            <div className="story-phone covered" data-covered="true">
              <p className="story-stars">★★★★★</p>
              <p className="bubble bubble-in">“Lovely team, thank you!”</p>
              <p className="bubble story-draft">
                Glad your <span className="cover">root canal</span> went well!
              </p>
            </div>
            <svg className="shield" viewBox="0 0 48 54">
              <path d="M24 2 45 10v16c0 13-9 22-21 26C12 48 3 39 3 26V10z" fill="#12302B" />
              <path className="draw" pathLength="1" d="m14 27 7 7 13-15" fill="none" stroke="#5FD3B4" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </InView>
      </section>

      <section className="beliefs-band">
        <div className="container">
          <div className="section-head">
            <h2>What we believe</h2>
          </div>
          <InView className="beliefs">
            {beliefs.map((belief) => (
              <div className="belief" key={belief.title}>
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {belief.icon}
                </svg>
                <div>
                  <h3>{belief.title}</h3>
                  <p>{belief.body}</p>
                </div>
              </div>
            ))}
          </InView>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="section-head">
            <h2>Where we’re headed</h2>
            <p>We’re starting with one thing and doing it well. The rest comes over time.</p>
          </div>
          <div className="road">
            <div className="road-now">
              <span>Now</span>
              <h3>Safe replies to Google reviews</h3>
              <p>A warm draft for every review, checked and ready for your one tap.</p>
            </div>
            <div className="road-later">
              <span>Later</span>
              <ul>
                {later.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="about-cta">
        <div className="container">
          <div className="cta-box">
            <h2>Questions or ideas? We’d love to hear them.</h2>
            <div className="about-cta-row">
              <a className="btn btn-mint" href={earlyAccessHref}>
                Get early access
              </a>
              <Link className="btn about-contact" href="/contact">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
