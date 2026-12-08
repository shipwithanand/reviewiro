import Link from "next/link";
import { WaitlistForm } from "@/components/WaitlistForm";
import { site } from "@/lib/site";

const COPY = {
  off: { title: "The check-up isn't switched on yet", body: "We're getting it ready. Please try again soon." },
  "not-found": {
    title: "We couldn't find that business on Google",
    body: "The link may be old or changed. Start again and pick your business from the list.",
  },
  "visitor-limit": { title: "That's a lot of check-ups from one place", body: "Please try again in an hour." },
  "visitor-day-limit": {
    title: "You've used today's free check-ups",
    body: "Each person can run 10 a day so the check-up stays free for everyone. Come back tomorrow, or join early access and we'll keep an eye on your profile for you.",
  },
  "month-limit": {
    title: "Free check-ups are full this month",
    body: "We keep the check-up free by running a set number each month. Leave your email and we'll send you a link to your check-up when they open again on the 1st.",
  },
  "site-limit": { title: "The free check-up is very busy today", body: "Please try again tomorrow. Sorry about that." },
  error: { title: "Google didn't answer just now", body: `Please try again in a minute. If it keeps happening, email ${site.emails.hello}.` },
} as const;

export function CheckUpProblem({ kind, placeId }: { kind: keyof typeof COPY; placeId?: string }) {
  const copy = COPY[kind];
  return (
    <div className="container cu-checking-wrap">
      <div className="card cu-checking">
        <h1 className="cu-checking-title">{copy.title}</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {copy.body}
        </p>
        {kind === "month-limit" || kind === "visitor-day-limit" ? (
          <div style={{ marginTop: 20 }}>
            <WaitlistForm source="check-up" compact placeId={placeId} sendCheckUp={kind === "month-limit"} />
          </div>
        ) : (
          <Link className="btn btn-primary" href="/check-up" style={{ marginTop: 24 }}>
            Start a new check-up
          </Link>
        )}
      </div>
    </div>
  );
}
