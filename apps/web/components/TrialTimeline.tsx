import type { CSSProperties } from "react";
import { InView } from "./InView";

/** Days in the sample month that get a new review, so the calendar has some life in it. */
const REVIEW_DAYS = [2, 4, 5, 8, 10, 11, 13];

function Check() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m5 10.5 3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Day({ day }: { day: number }) {
  if (day === 1) {
    return (
      <li className="cal-day cal-setup" style={{ "--d": 0 } as CSSProperties}>
        <span className="cal-num">1</span>
        <svg className="cal-icon" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" strokeWidth="2.6" />
          <path
            d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M7.5 24.5l2.8-2.8M21.7 10.3l2.8-2.8"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
        <span className="cal-tag">Set up</span>
      </li>
    );
  }
  if (day === 15) {
    return (
      <li className="cal-day cal-choice" style={{ "--d": 14 } as CSSProperties}>
        <span className="cal-num">15</span>
        <span className="cal-pills" aria-hidden="true">
          <b>Plan</b>
          <b>Free</b>
        </span>
      </li>
    );
  }
  const review = REVIEW_DAYS.indexOf(day);
  return (
    <li className={review >= 0 ? "cal-day cal-review" : "cal-day"} style={{ "--i": review, "--d": day - 1 } as CSSProperties}>
      <span className="cal-num">{day}</span>
      {review >= 0 && (
        <span className="cal-card" aria-hidden="true">
          <span className="cal-stars">★★★★★</span>
          <i />
          <i />
          <span className="cal-check">
            <Check />
          </span>
        </span>
      )}
    </li>
  );
}

const moments = [
  {
    key: "setup",
    when: "Day 1",
    title: "Set up in about five minutes",
    body: "Pick your type of business, your tone and how you sign off. Then connect Google with Google’s own sign-in. We never see your password.",
  },
  {
    key: "review",
    when: "Days 1 to 14",
    title: "Approve replies as reviews come in",
    body: "Each new review lands in your email with a safe draft. Tap Approve and post, or change a few words first. Nothing posts without you.",
  },
  {
    key: "choice",
    when: "Day 15",
    title: "You choose what happens",
    body: "Pick a plan to keep going, or move to Free with 10 replies a month. No card on file, so nothing is charged unless you choose a plan.",
  },
];

/** "What happens next": the 14-day trial drawn as a calendar, then the three moments in plain words. */
export function TrialTimeline() {
  return (
    <div className="trial">
      <div className="trial-head">
        <p className="label">Your first two weeks</p>
        <h2>What happens when your spot opens.</h2>
        <p>Every paid plan starts with 14 days free. No card, no contract.</p>
      </div>

      <InView className="cal-wrap">
        <ol className="cal" aria-label="A sample 14-day trial: set up on day 1, approve replies as reviews arrive, choose a plan on day 15">
          {Array.from({ length: 15 }, (_, i) => (
            <Day key={i} day={i + 1} />
          ))}
        </ol>
      </InView>

      <ol className="trial-moments">
        {moments.map((m) => (
          <li key={m.key} className={`trial-moment trial-${m.key}`}>
            <span className="trial-swatch" aria-hidden="true" />
            <p className="trial-when">{m.when}</p>
            <h3>{m.title}</h3>
            <p>{m.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
