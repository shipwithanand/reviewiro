import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "Why we built Reviewiro: replying to reviews should be quick, kind and safe.",
};

export default function AboutPage() {
  return (
    <main>
      <div className="container page-hero">
        <p className="label">About</p>
        <h1 style={{ marginTop: 8 }}>Replying to reviews should be quick, kind and safe.</h1>
        <p>Reviewiro is a small, independent software company building tools for local businesses.</p>
      </div>
      <section style={{ paddingTop: 16 }}>
        <div className="container">
          <div className="prose">
          <h2>Why we built it</h2>
          <p>
            Replying to Google reviews matters. People read the replies, and Google notices businesses that
            respond. But owners are busy, and the reply is usually typed between appointments on a phone.
          </p>
          <p>
            For a dental office or a clinic, that quick reply carries real risk. A friendly “glad your
            root canal went well” confirms someone is a patient and describes their care in public.
            Practices have paid federal penalties for exactly that.
          </p>
          <p>
            We built Reviewiro so the safe reply is also the easy one. It drafts a warm reply, checks it
            against clear rules for your type of business, and waits for your one-tap approval. You stay in
            charge of every word.
          </p>
          <h2>What we believe</h2>
          <ul>
            <li>Nothing posts without a person saying yes.</li>
            <li>Rules should be enforced by software, not left to memory on a busy day.</li>
            <li>Busy owners shouldn’t have to learn a new dashboard. Email is enough.</li>
            <li>Your data is yours. We use it to run your replies and nothing else.</li>
          </ul>
          <h2>Where we’re headed</h2>
          <p>
            We’re starting with Google reviews. Over time, Reviewiro will help local businesses understand
            what customers say, keep their Google profile in good shape and never miss a call.
          </p>
          <p>
            Questions or ideas? We’d love to hear from you on our <Link href="/contact">contact page</Link>.
          </p>
          </div>
        </div>
      </section>
    </main>
  );
}
