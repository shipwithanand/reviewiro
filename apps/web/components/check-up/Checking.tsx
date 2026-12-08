"use client";

import { useEffect, useState } from "react";
import { MIN_CHECK_MS, checkStart } from "./timing";

/**
 * The steps of the check-up, ticked off one by one over a few seconds.
 * Shown while Google answers, and kept up until MIN_CHECK_MS has passed.
 */
export function Checking({ phrase }: { phrase: string }) {
  const steps = [
    "Finding your Google profile",
    "Checking your name, address, category and hours",
    "Counting your reviews and rating",
    `Comparing you with the top 3 for “${phrase}” near you`,
    "Reading your website",
    "Writing your fixes in plain words",
  ];
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = checkStart();
    const tick = () => setElapsed(Date.now() - start);
    tick();
    const timer = setInterval(tick, 150);
    return () => clearInterval(timer);
  }, []);

  // Spread the steps over the minimum time; the last one stays "in progress" until results arrive.
  const perStep = MIN_CHECK_MS / steps.length;
  const current = Math.min(steps.length - 1, Math.floor(elapsed / perStep));

  return (
    <div className="container cu-checking-wrap">
      <div className="card cu-checking" role="status" aria-live="polite">
        <p className="cu-small muted">Checking your profile…</p>
        <h1 className="cu-checking-title">This takes a few seconds</h1>
        <ol className="cu-steps">
          {steps.map((step, i) => {
            const state = i < current ? "done" : i === current ? "now" : "next";
            return (
              <li key={step} className={`cu-step-${state}`}>
                <span className="cu-step-icon" aria-hidden="true">
                  {state === "done" ? "✓" : ""}
                </span>
                {step}
              </li>
            );
          })}
        </ol>
        <p className="cu-did-you-know">
          <strong>Did you know?</strong> 3 in 4 people only read reviews from the last 3 months.
        </p>
      </div>
    </div>
  );
}
