import type { Metadata } from "next";
import { Street } from "@/components/Shop";
import { TrialTimeline } from "@/components/TrialTimeline";
import { JsonLd } from "@/components/JsonLd";
import { faqLd } from "@/lib/seo";
import type { ShopKind } from "@/lib/samples";
import { earlyAccessHref, plans } from "@/lib/site";

const planShops: Record<string, ShopKind[]> = {
  Free: ["shop"],
  Friendly: ["cafe"],
  Protected: ["dental"],
  Group: ["vet", "law", "salon"],
};

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple per-location pricing. From $19 a month, or $59 per location for dental, medical, vet, law and accounting. Now in early access.",
  alternates: { canonical: "/pricing" },
};

const pricingFaqs = [
  {
    q: "Can I start today?",
    a: "Reviewiro is in early access, opening to a few businesses at a time. Join the list and we’ll email you when your spot opens. Your 14-day free trial starts then, with no card needed.",
  },
  {
    q: "What counts as a location?",
    a: "One business address on Google, with its own reviews. A practice with two offices has two locations.",
  },
  {
    q: "Which plan is right for me?",
    a: "If you work with patients or clients (dental, medical, vet, law or accounting), choose Protected. Its strict rules keep private details out of every reply. Everyone else is well served by Friendly.",
  },
  {
    q: "Can I cancel any time?",
    a: "Yes. Monthly plans stop at the end of the month you cancel in. Your replies already posted stay on Google.",
  },
];

export default function PricingPage() {
  return (
    <main>
      <JsonLd data={faqLd(pricingFaqs)} />
      <div className="page-top pricing-top">
        <div className="container page-hero">
          <p className="label">Pricing</p>
          <h1 style={{ marginTop: 8 }}>Simple pricing, per location.</h1>
          <p>
            Reviewiro is in early access. Join the list and we’ll email you when your spot opens. From
            then, every paid plan starts with a 14-day free trial, no card needed.
          </p>
        </div>
      </div>

      <section className="pricing-plans">
        <div className="container">
          <div className="plan-pick">
            <div className="plan-pick-main">
              <p className="label">Work with patients or clients?</p>
              <p className="plan-pick-title">
                Dental, medical, vet, law and accounting choose <strong>Protected</strong>:{" "}
                <span className="plan-pick-price">$59</span> per location a month.
              </p>
              <p className="plan-pick-sub">
                Strict rules keep patient and client details out of every reply, including edits from your team.
              </p>
            </div>
            <div className="plan-pick-other">
              <p>Restaurants, shops and services</p>
              <p>
                <strong>Friendly</strong>, $19 per location a month
              </p>
            </div>
          </div>
        </div>
        <div className="container plans">
          {plans.map((plan) => (
            <div className={`card plan${plan.highlight ? " plan-highlight" : ""}`} key={plan.name}>
              {plan.highlight && <span className="plan-badge">Best for practices</span>}
              <Street kinds={planShops[plan.name] ?? []} />
              <h3>{plan.name}</h3>
              <p className="for">{plan.forWho}</p>
              <p className="price">{plan.price}</p>
              <p className="unit">{plan.unit}</p>
              <ul>
                {plan.features.map((f) => (
                  <li key={f}>
                    <span className="check">✓</span> {f}
                  </li>
                ))}
              </ul>
              <a className={`btn ${plan.highlight ? "btn-primary" : "btn-ghost"}`} href={earlyAccessHref}>
                Get early access
              </a>
            </div>
          ))}
        </div>
        <p className="container plans-note">Joining the early-access list is free and you can leave it any time.</p>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <TrialTimeline />
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="faq">
            {pricingFaqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
