import type { Metadata } from "next";
import { ReplyGenerator } from "@/components/reply-generator/ReplyGenerator";
import { placesFromEnv } from "@/lib/check-up/config";
import { replyModelFromEnv } from "@/lib/reply-generator/config";
import { earlyAccessHref } from "@/lib/site";
import "@/components/reply-generator/reply-generator.css";

// Render per request, so turning the tool on is just adding the env vars
// (a static page would keep whatever the keys were at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Free AI review reply generator",
  description:
    "Find your business and get a ready-to-post reply to each of your Google reviews, in your tone and your customer's language. Free, no sign-up.",
};

export default function ReplyGeneratorPage() {
  return (
    <main className="rg">
      <section className="rg-hero">
        <div className="container rg-hero-row">
          <div className="rg-hero-copy">
            <p className="rg-kicker">Free tool · No sign-up</p>
            <h1>
              A thoughtful reply to every review, <em>in seconds.</em>
            </h1>
            <p className="rg-lede">
              Find your business and we’ll write a reply to each of your latest Google reviews. Pick the tone, copy it, post
              it.
            </p>
          </div>
          <HeroArt />
        </div>
      </section>

      <div className="container rg-body">
        <ReplyGenerator placesOn={placesFromEnv() !== null} aiOn={replyModelFromEnv() !== null} />

        <section className="rg-cta">
          <div>
            <p className="rg-kicker">Reviewiro</p>
            <h2>Get replies drafted for every review</h2>
            <p>
              No more copying and pasting. When a new review comes in, Reviewiro writes the reply and emails it to you.
              One tap to approve, and it’s posted.
            </p>
          </div>
          <a className="btn btn-mint" href={earlyAccessHref}>
            Get early access
          </a>
        </section>
      </div>
    </main>
  );
}

/** A review turning into a reply, drawn with HTML so it stays crisp. */
function HeroArt() {
  return (
    <div className="rg-art" aria-hidden="true">
      <div className="rg-art-review">
        <div className="rg-art-head">
          <span className="rg-avatar">J</span>
          <div>
            <strong>Jenna M.</strong>
            <span className="stars">★★★★★</span>
          </div>
        </div>
        <p>Best brunch in town. The lemon ricotta pancakes were unreal!</p>
      </div>
      <div className="rg-art-reply">
        <span className="rg-reply-tag">
          <span className="rg-dot" /> Your reply
        </span>
        <p>Hi Jenna, thank you! We’re so glad the pancakes were a hit. See you next Sunday?</p>
        <span className="rg-art-copy">✓ Copied</span>
      </div>
    </div>
  );
}
