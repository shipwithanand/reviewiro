"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { demoReviews } from "@/lib/samples";

type Phase = "waiting" | "writing" | "checking" | "ready" | "live";

const status: Record<Phase, string> = {
  waiting: "New Google review",
  writing: "Writing a reply",
  checking: "Checking for private details",
  ready: "Ready for you",
  live: "Live on Google",
};

const WORD_MS = 60;

/** A small working version of the product. It stops and waits for a tap, just like the real thing. */
export function HeroDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [started, setStarted] = useState(false);
  const review = demoReviews[index % demoReviews.length]!;
  const words = review.reply.split(" ");

  // Start when the demo is on screen, so phone visitors don't miss it.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setStarted(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const next: Partial<Record<Phase, [Phase, number]>> = {
      waiting: ["writing", 1300],
      writing: ["checking", words.length * WORD_MS + 500],
      checking: ["ready", 1700],
    };
    const step = next[phase];
    if (!step) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPhase(still ? "ready" : step[0]), still ? 0 : step[1]);
    return () => clearTimeout(timer);
  }, [started, phase, words.length]);

  function tap() {
    if (phase === "ready") return setPhase("live");
    if (phase === "live") {
      setIndex((i) => i + 1);
      setPhase("waiting");
    }
  }

  return (
    <div className="demo" ref={ref} data-phase={phase} role="group" aria-label="Try it: approve a sample reply">
      <div className="demo-status">
        <span className="demo-dot" aria-hidden="true" />
        <span aria-live="polite">{status[phase]}</span>
        <span className="demo-business">{review.business}</span>
      </div>

      <div className="demo-card" key={index}>
        <div className="review-top">
          <span className="avatar" aria-hidden="true">{review.name[0]}</span>
          <strong>{review.name}</strong>
          <span className="stars" role="img" aria-label={`${review.stars} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={n > review.stars ? "star-off" : undefined} style={{ "--i": n } as CSSProperties}>
                ★
              </span>
            ))}
          </span>
        </div>
        <p className="demo-review">
          “
          {review.text.map((part, i) =>
            typeof part === "string" ? part : <mark key={i} className="private">{part.private}</mark>,
          )}
          ”
        </p>

        <div className="demo-reply">
          <p className="demo-reply-label">Your reply</p>
          <p>
            {words.map((word, i) => (
              <span key={i} className="word" style={{ "--i": i } as CSSProperties}>
                {word}{" "}
              </span>
            ))}
          </p>
          <span className="scan" aria-hidden="true" />
        </div>

        <div className="tags demo-tags">
          <span className="tag tag-safe">✓ {review.safeTag}</span>
          <span className="tag tag-plain">{review.leftOut}</span>
        </div>

        <div className="demo-action">
          <button type="button" className="btn btn-primary" onClick={tap} disabled={phase !== "ready" && phase !== "live"}>
            {phase === "live" ? "Try another review" : "Approve and post"}
          </button>
          <span className="burst" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>
        </div>
      </div>

      <p className="demo-hint">
        {phase === "live"
          ? "That’s it. One tap and you’re done."
          : phase === "ready"
            ? "Go on, tap Approve. Nothing posts until you do."
            : "Nothing posts without you."}
      </p>
    </div>
  );
}
