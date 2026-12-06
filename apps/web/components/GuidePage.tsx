import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "./JsonLd";
import { articleLd } from "@/lib/seo";
import { earlyAccessHref } from "@/lib/site";
import type { Guide } from "@/lib/guides";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** One guide: title band, readable body, and a short pitch at the end. */
export function GuidePage({ guide, children }: { guide: Guide; children: ReactNode }) {
  return (
    <main>
      <JsonLd data={articleLd(guide)} />
      <div className="page-top guide-top">
        <div className="container">
          <nav className="guide-crumbs" aria-label="Breadcrumb">
            <Link href="/guides">Guides</Link>
          </nav>
          <h1>{guide.title}</h1>
          <p className="guide-lead">{guide.description}</p>
          <p className="guide-meta">
            By the Reviewiro team · <time dateTime={guide.published}>{dateFormat.format(new Date(guide.published))}</time>
          </p>
        </div>
      </div>
      <article className="container guide">
        {children}
        <p className="guide-note">
          This guide is general information, not legal advice. Ask your own advisor about your obligations.
        </p>
        <aside className="guide-cta">
          <h2>Let Reviewiro check every reply before it posts.</h2>
          <p>
            Reviewiro drafts a warm reply to each new Google review, checks it against the privacy rules for your
            practice, and waits for your one-tap approval. Nothing posts without you.
          </p>
          <a className="btn btn-primary" href={earlyAccessHref}>
            Get early access
          </a>
        </aside>
      </article>
    </main>
  );
}

/** A side-by-side "don't / do" pair of replies. */
export function ReplyPair({ review, unsafe, safe }: { review: string; unsafe: string; safe: string }) {
  return (
    <div className="guide-pair">
      <p className="guide-pair-review">
        <span>The review</span>“{review}”
      </p>
      <div className="guide-pair-grid">
        <div className="guide-reply guide-reply-risk">
          <span>Don’t reply like this</span>
          <p>“{unsafe}”</p>
        </div>
        <div className="guide-reply guide-reply-safe">
          <span>Reply like this</span>
          <p>“{safe}”</p>
        </div>
      </div>
    </div>
  );
}
