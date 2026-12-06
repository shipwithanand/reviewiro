import type { Metadata } from "next";
import Link from "next/link";
import { GuidePage, ReplyPair } from "@/components/GuidePage";
import { guide } from "@/lib/guides";
import { negativeExample, positiveExample } from "@/lib/guides/templates";

const g = guide("can-dentists-respond-to-google-reviews");

export const metadata: Metadata = {
  title: g.title,
  description: g.description,
  alternates: { canonical: `/guides/${g.slug}` },
};

export default function Page() {
  return (
    <GuidePage guide={g}>
      <h2>The short answer: yes</h2>
      <p>
        No federal law stops a dental practice from replying to its Google reviews. The{" "}
        <a
          href="https://www.ama-assn.org/practice-management/sustainability/are-physicians-are-prohibited-responding-online-patient-reviews"
          rel="noopener"
          target="_blank"
        >
          American Medical Association says the same for doctors ↗
        </a>
        . Replying is a good idea. Future patients read your replies to see how you treat people.
      </p>
      <p>
        The catch is what you say. Under HIPAA, you can’t share anything about a patient in public, and that includes
        the fact that they’re your patient at all. It doesn’t matter that they posted first. Their review is their
        story to tell, not permission for you to add to it.
      </p>

      <h2>What a reply can say</h2>
      <ul>
        <li>Thank you for taking the time to write.</li>
        <li>How your team works in general: “we take time to explain everything,” “we work hard to stay on time.”</li>
        <li>An invitation to call the office and talk in private.</li>
        <li>Your practice name or team sign-off.</li>
      </ul>

      <h2>What a reply can’t say</h2>
      <ul>
        <li>Anything that confirms they’re a patient: “your visit,” “your appointment,” “see you next time.”</li>
        <li>Any treatment, even one they named: crowns, implants, cleanings, braces.</li>
        <li>Insurance, bills, payment plans or prices for their care.</li>
        <li>Dates, times, or what happened in the chair.</li>
        <li>Their name. Using it in your reply ties your practice to a real person.</li>
      </ul>

      <h2>A happy review</h2>
      <ReplyPair {...positiveExample} />
      <p>
        The first reply sounds friendly, but it confirms Sarah is a patient, names her treatment and mentions her
        next appointment. The second is just as warm and says nothing about anyone’s care.
      </p>

      <h2>An unhappy review</h2>
      <ReplyPair {...negativeExample} />
      <p>
        Explaining what really happened feels fair, but it shares details about two patients and an insurance claim.
        Keep the public reply short and kind, and have the real conversation on the phone. For more examples, see{" "}
        <Link href="/guides/reply-to-negative-review-hipaa">five safe replies to negative reviews</Link>.
      </p>

      <h2>Why this matters</h2>
      <p>
        Practices have paid between $10,000 and $50,000 for replies like the ones above.{" "}
        <Link href="/guides/hipaa-fines-for-review-replies">Read the four real cases</Link>.
      </p>
    </GuidePage>
  );
}
