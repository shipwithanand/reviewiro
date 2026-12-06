import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Guides: replying to reviews safely",
  description: "Plain answers for dental practices and local businesses on replying to Google reviews without giving away private details.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <main>
      <div className="page-top">
        <div className="container page-hero">
          <p className="label">Guides</p>
          <h1 style={{ marginTop: 8 }}>Reply to reviews without saying too much.</h1>
          <p>Plain answers for practices and local businesses, with real cases and replies you can copy.</p>
        </div>
      </div>
      <section style={{ paddingTop: 40 }}>
        <div className="container guide-list">
          {guides.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="card guide-card">
              <h2>{g.title}</h2>
              <p>{g.description}</p>
              <span className="guide-card-more">Read the guide →</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
