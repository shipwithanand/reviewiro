import Link from "next/link";
import { CoveredReply } from "@/components/CoveredReply";
import { FeatureArt } from "@/components/FeatureArt";
import { HeroDemo } from "@/components/HeroDemo";
import { InView } from "@/components/InView";
import { ProductShots } from "@/components/ProductShots";
import { Street } from "@/components/Shop";
import { StepArt } from "@/components/StepArt";
import { StreetPicker } from "@/components/StreetPicker";
import { TrialTimeline } from "@/components/TrialTimeline";
import { WaitlistForm } from "@/components/WaitlistForm";
import { safeDentalReply } from "@/lib/samples";
import { priceSummary } from "@/lib/site";

const steps = [
  {
    title: "A new review comes in",
    body: "Reviewiro watches your Google Business Profile and picks up every new review, happy or not.",
  },
  {
    title: "We draft a safe reply",
    body: "A warm reply in your voice, checked against the privacy rules for your type of business before you ever see it.",
  },
  {
    title: "You tap Approve",
    body: "The draft lands in your email. Tap Approve and post, and it goes live as your business. Nothing posts without you.",
  },
];

const features = [
  {
    title: "One tap from your inbox",
    body: "No app to learn and no dashboard to check. Approve from the email, on your phone or computer.",
  },
  {
    title: "Rules that are enforced",
    body: "Every reply is checked before it posts, including edits from your team. Risky wording is blocked, not just flagged.",
  },
  {
    title: "Your voice, your sign-off",
    body: "Pick a tone and how you sign off once. Every draft sounds like you on a good day.",
  },
  {
    title: "Calm replies to unhappy reviews",
    body: "A kind reply that invites a call, with no arguing and no details about the visit, bills or insurance.",
  },
  {
    title: "A check of your old replies",
    body: "When you join, we look through replies you already posted and point out any that reveal too much.",
  },
  {
    title: "Confirms it went live",
    body: "We check that Google actually published your reply. If Google holds one, we tell you and help you fix it.",
  },
];

const faqs = [
  {
    q: "Does Reviewiro post replies without asking me?",
    a: "No. Every reply waits for your approval. You or a teammate you choose taps Approve before anything goes to Google.",
  },
  {
    q: "Do you need my Google password?",
    a: "No. You connect your Google Business Profile with Google's own sign-in, and you can disconnect at any time from your Google account.",
  },
  {
    q: "Which review sites do you support?",
    a: "Google reviews for now. We'd rather do one thing really well before adding more.",
  },
  {
    q: "Is this legal advice?",
    a: "No. Reviewiro helps you avoid common mistakes, like mentioning a treatment or a bill in a public reply, but it isn't a lawyer. Ask your own advisor about your obligations.",
  },
  {
    q: "What happens to my reviews and data?",
    a: "We use them only to draft, check and post your replies. We never sell your data. Our privacy policy explains exactly what we keep and why.",
  },
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="label">For dental practices and local businesses</p>
            <h1 style={{ marginTop: 12 }}>
              Reply warmly. <br />
              Reveal nothing.
            </h1>
            <p className="hero-sub">
              Reviewiro drafts a warm reply to every new Google review, checks it against the privacy
              rules for your business, and sends it to you to approve with one tap.
            </p>
            <div className="hero-ctas">
              <a className="btn btn-primary" href="#early-access">
                Get early access
              </a>
              <a className="btn btn-ghost" href="#how-it-works">
                See how it works
              </a>
            </div>
            <p className="hero-note">
              Now in early access. {priceSummary}{" "}
              <Link href="/pricing" className="hero-note-link">
                See pricing
              </Link>
            </p>
          </div>

          <HeroDemo />
        </div>
      </section>

      <div className="risk-band">
        <InView className="container risk-grid">
          <div>
            <p className="label">Why it matters</p>
            <h2 style={{ marginTop: 8 }}>
              One careless reply can cost a practice <span className="mint">$10,000 to $50,000</span>.
            </h2>
            <p>
              Dental practices have paid federal privacy penalties for replies that mentioned a patient’s
              treatment or insurance. A kind thank-you can say too much without anyone noticing. Reviewiro
              catches it before it posts.
            </p>
          </div>
          <div className="receipt-slot" aria-hidden="true">
            <div className="receipt">
              <strong>One quick reply</strong>
              <span>Named a treatment</span>
              <span>Mentioned insurance</span>
              <b>$10,000 to $50,000</b>
            </div>
          </div>
        </InView>
      </div>

      <section id="how-it-works">
        <div className="container">
          <div className="section-head">
            <p className="label">How it works</p>
            <h2>Three steps. About five seconds of your time.</h2>
          </div>
          <InView className="steps">
            {steps.map((step, i) => (
              <div className="step" key={step.title}>
                <StepArt step={i} />
                <h3>
                  {i + 1}. {step.title}
                </h3>
                <p>{step.body}</p>
              </div>
            ))}
          </InView>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">The real product</p>
            <h2>All your reviews, on one calm screen.</h2>
            <p>Check the inbox when you like, or just tap Approve in the email. Either way it takes seconds.</p>
          </div>
          <ProductShots />
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">The difference</p>
            <h2>Same review. Two very different replies.</h2>
            <p>To the review “Dr. Patel was so gentle with my crown replacement.”</p>
          </div>
          <InView className="compare">
            <div className="card card-risk">
              <h3>
                <span className="dot" style={{ background: "#A8401D" }} /> A quick reply, written in a hurry
              </h3>
              <CoveredReply />
            </div>
            <div className="card card-safe">
              <h3>
                <span className="dot" style={{ background: "#1F7A60" }} /> What Reviewiro drafts
              </h3>
              <p className="quote">“{safeDentalReply}”</p>
              <p className="why">Warm and personal, with no details about anyone’s care.</p>
            </div>
          </InView>
          <div className="privacy-promise">
            <span className="privacy-promise-icon" aria-hidden="true">✓</span>
            <p>
              <strong>Our promise on patient details.</strong> A Reviewiro reply never confirms that
              someone is your patient or client, and never mentions a visit, treatment, bill or insurance.
              Nothing posts until you approve it.
            </p>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">Made for your business</p>
            <h2>The right rules for the work you do.</h2>
            <p>Tap a shop to see how its replies work. You pick your business type once, and we use its rules every time.</p>
          </div>
          <StreetPicker />
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">What you get</p>
            <h2>Everything you need. Nothing to learn.</h2>
          </div>
          <InView className="features">
            {features.map((f, i) => (
              <div className="card feature" key={f.title}>
                <FeatureArt index={i} />
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </InView>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <TrialTimeline />
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head center">
            <p className="label">Questions</p>
            <h2>Good questions, plain answers.</h2>
          </div>
          <div className="faq">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-box">
            <h2>Win more local customers, one review at a time.</h2>
            <p>Reviewiro is opening to a small group of businesses first. Want in?</p>
            <div id="early-access">
              <WaitlistForm source="home" tone="dark" />
            </div>
            <p style={{ fontSize: 14 }}>
              Or see <Link href="/pricing" style={{ color: "#5FD3B4" }}>pricing</Link>.
            </p>
            <InView className="cta-street">
              <Street kinds={["cafe", "dental", "shop", "law", "salon", "vet"]} />
            </InView>
          </div>
        </div>
      </section>
    </main>
  );
}
