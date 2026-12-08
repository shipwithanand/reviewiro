import Link from "next/link";
import { site } from "@/lib/site";

const COPY = {
  off: { title: "The check-up isn't switched on yet", body: "We're getting it ready. Please try again soon." },
  "not-found": {
    title: "We couldn't find that business on Google",
    body: "The link may be old or changed. Start again and pick your business from the list.",
  },
  "visitor-limit": { title: "That's a lot of check-ups from one place", body: "Please try again in an hour." },
  "site-limit": { title: "The free check-up is very busy today", body: "Please try again tomorrow. Sorry about that." },
  error: { title: "Google didn't answer just now", body: `Please try again in a minute. If it keeps happening, email ${site.emails.hello}.` },
} as const;

export function CheckUpProblem({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  return (
    <div className="container cu-checking-wrap">
      <div className="card cu-checking">
        <h1 className="cu-checking-title">{copy.title}</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {copy.body}
        </p>
        <Link className="btn btn-primary" href="/check-up" style={{ marginTop: 24 }}>
          Start a new check-up
        </Link>
      </div>
    </div>
  );
}
