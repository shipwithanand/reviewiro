import Link from "next/link";
import { earlyAccessHref } from "@/lib/site";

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
            <h1 style={{ marginTop: 12 }}>Reply warmly. Reveal nothing.</h1>
            <p className="hero-sub">
              Reviewiro drafts a warm reply to every new Google review, checks it against the privacy
              rules for your business, and sends it to you to approve with one tap.
            </p>
            <div className="hero-ctas">
              <a className="btn btn-primary" href={earlyAccessHref}>
                Get early access
              </a>
              <a className="btn btn-ghost" href="#how-it-works">
                See how it works
              </a>
            </div>
            <p className="hero-note">14-day free trial, no card needed. Google reviews only, for now.</p>
          </div>

          <div className="hero-panel" aria-label="Example of a drafted reply">
            <p className="panel-caption">New review · Maple Grove Dental</p>
            <div className="card">
              <div className="review-top">
                <strong>Sarah M.</strong>
                <span className="stars" aria-label="5 stars">★★★★★</span>
                <span className="review-time">2 hours ago</span>
              </div>
              <p className="review-text">“Dr. Patel was so gentle with my crown replacement. Highly recommend!”</p>
              <p className="reply">
                Thank you so much for sharing this! Our team works hard to make every visit calm and
                comfortable. We’re so glad you’re part of our family.
              </p>
              <div className="tags">
                <span className="tag tag-safe">✓ Privacy-safe</span>
                <span className="tag tag-plain">Dental rules</span>
              </div>
              <div className="approve-row" aria-hidden="true">
                <span className="approve-yes">Approve and post</span>
                <span className="approve-edit">Edit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="risk-band">
        <div className="container">
          <p className="label" style={{ color: "#5FD3B4" }}>Why it matters</p>
          <h2 style={{ marginTop: 8 }}>
            One careless reply can cost a practice <span className="mint">$10,000 to $50,000</span>.
          </h2>
          <p>
            Dental practices have paid federal privacy penalties for replies that mentioned a patient’s
            treatment or insurance. A kind thank-you can say too much without anyone noticing. Reviewiro
            catches it before it posts.
          </p>
        </div>
      </div>

      <section id="how-it-works">
        <div className="container">
          <div className="section-head">
            <p className="label">How it works</p>
            <h2>Three steps. About five seconds of your time.</h2>
          </div>
          <div className="steps">
            {steps.map((step, i) => (
              <div className="card step" key={step.title}>
                <span className="num">{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">The difference</p>
            <h2>Same review. Two very different replies.</h2>
            <p>To the review “Dr. Patel was so gentle with my crown replacement.”</p>
          </div>
          <div className="compare">
            <div className="card card-risk">
              <h3>
                <span className="dot" style={{ background: "#A8401D" }} /> A quick reply, written in a hurry
              </h3>
              <p className="quote">
                “Thanks Sarah! So glad your <mark className="mark-risk">crown replacement</mark> went well.
                See you at your <mark className="mark-risk">six-month cleaning</mark>, and don’t worry, your{" "}
                <mark className="mark-risk">insurance</mark> should cover the rest.”
              </p>
              <p className="why">Confirms she’s a patient, names her treatment and mentions her insurance.</p>
            </div>
            <div className="card card-safe">
              <h3>
                <span className="dot" style={{ background: "#1F7A60" }} /> What Reviewiro drafts
              </h3>
              <p className="quote">
                “Thank you so much for sharing this! Our team works hard to make every visit calm and
                comfortable. We’re so glad you’re part of our family.”
              </p>
              <p className="why">Warm and personal, with no details about anyone’s care.</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">Made for your business</p>
            <h2>The right rules for the work you do.</h2>
            <p>Pick your business type once. Reviewiro uses the matching set of rules for every reply.</p>
          </div>
          <div className="industries">
            <div className="card">
              <span className="tag tag-safe">Strict rules</span>
              <h3>Health and professional services</h3>
              <p>For businesses where a reply can reveal private details about a patient or client.</p>
              <div className="chips">
                {["Dental", "Medical", "Veterinary", "Law", "Accounting"].map((c) => (
                  <span className="chip" key={c}>{c}</span>
                ))}
              </div>
              <ul className="rule-list">
                <li><span className="check">✓</span> Never confirms someone is a patient or client</li>
                <li><span className="check">✓</span> Keeps out treatments, visits, cases, bills and insurance</li>
                <li><span className="check">✓</span> Moves hard conversations to a private call</li>
              </ul>
            </div>
            <div className="card">
              <span className="tag tag-plain">Friendly rules</span>
              <h3>Restaurants, shops and services</h3>
              <p>For businesses that want to sound human and keep every reply clean and on-brand.</p>
              <div className="chips">
                {["Restaurants", "Retail", "Home services", "Salons", "And more"].map((c) => (
                  <span className="chip" key={c}>{c}</span>
                ))}
              </div>
              <ul className="rule-list">
                <li><span className="check">✓</span> No discounts or offers in exchange for reviews</li>
                <li><span className="check">✓</span> No links or other phone numbers</li>
                <li><span className="check">✓</span> Never argues with a customer</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <p className="label">What you get</p>
            <h2>Everything you need. Nothing to learn.</h2>
          </div>
          <div className="features">
            {features.map((f) => (
              <div className="card" key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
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
            <a className="btn btn-mint" href={earlyAccessHref}>
              Get early access
            </a>
            <p style={{ fontSize: 14 }}>
              Or see <Link href="/pricing" style={{ color: "#5FD3B4" }}>pricing</Link>.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
