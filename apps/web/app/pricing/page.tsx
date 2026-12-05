import type { Metadata } from "next";
import { Street } from "@/components/Shop";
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
  description: "Simple per-location pricing. Start free, with a 14-day trial and no card needed.",
};

const pricingFaqs = [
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
      <div className="page-top pricing-top">
        <div className="container page-hero">
          <p className="label">Pricing</p>
          <h1 style={{ marginTop: 8 }}>Simple pricing, per location.</h1>
          <p>
            Every paid plan starts with a 14-day free trial, no card needed. One bad reply can cost
            thousands. Reviewiro costs less than a lunch out.
          </p>
        </div>
      </div>

      <section className="pricing-plans">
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
                {plan.name === "Free" ? "Start free" : "Get early access"}
              </a>
            </div>
          ))}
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
