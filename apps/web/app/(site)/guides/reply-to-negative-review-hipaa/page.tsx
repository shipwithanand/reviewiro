import type { Metadata } from "next";
import Link from "next/link";
import { GuidePage } from "@/components/GuidePage";
import { guide } from "@/lib/guides";
import { negativeReviewTemplates } from "@/lib/guides/templates";

const g = guide("reply-to-negative-review-hipaa");

export const metadata: Metadata = {
  title: g.title,
  description: g.description,
  alternates: { canonical: `/guides/${g.slug}` },
};

const giveaways = ["your visit", "your appointment", "your treatment", "your bill", "your insurance", "we checked your chart", "as we discussed", "see you next time"];

export default function Page() {
  return (
    <GuidePage guide={g}>
      <p>
        A bad review stings, and the urge to explain is strong. But in a health practice, explaining is the risky part.
        Most{" "}
        <Link href="/guides/hipaa-fines-for-review-replies">HIPAA fines for review replies</Link> came from practices
        answering an unhappy patient with the “real story.”
      </p>
      <p>The good news: a short, kind reply works better anyway. It shows future patients you listen, and it moves the conversation somewhere private.</p>

      <h2>The three-part reply</h2>
      <ol>
        <li>
          <strong>Thank them</strong> for writing, without saying they’re a patient.
        </li>
        <li>
          <strong>Show you care</strong> by talking about how your office works in general.
        </li>
        <li>
          <strong>Invite a private call</strong> with a named role, like your practice manager.
        </li>
      </ol>

      <h2>Five replies you can use</h2>
      <p>Change the wording to sound like you. Each one leaves out anything about the person’s care.</p>
      <div className="template-list">
        {negativeReviewTemplates.map((t) => (
          <section className="template" key={t.situation}>
            <h3>{t.situation}</h3>
            <p>“{t.reply}”</p>
          </section>
        ))}
      </div>

      <h2>Words that give it away</h2>
      <p>These phrases confirm someone is your patient, or share details of their care. Leave them out of public replies:</p>
      <ul className="giveaways">
        {giveaways.map((w) => (
          <li key={w}>“{w}”</li>
        ))}
      </ul>

      <h2>Before you post</h2>
      <ul>
        <li>Wait an hour. A calm reply is a safer reply.</li>
        <li>Read it as a stranger would. Could they learn anything about the reviewer’s care?</li>
        <li>If the review is fake or breaks Google’s rules, report it to Google instead of arguing in public.</li>
      </ul>
    </GuidePage>
  );
}
