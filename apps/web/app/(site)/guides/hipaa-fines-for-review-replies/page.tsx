import type { Metadata } from "next";
import Link from "next/link";
import { GuidePage } from "@/components/GuidePage";
import { guide } from "@/lib/guides";

const g = guide("hipaa-fines-for-review-replies");

export const metadata: Metadata = {
  title: g.title,
  description: g.description,
  alternates: { canonical: `/guides/${g.slug}` },
};

const cases = [
  {
    who: "Elite Dental Associates",
    where: "Dallas, Texas",
    year: "2019",
    amount: "$10,000",
    kind: "Settlement",
    what: "Replies to patients’ reviews on social media included a patient’s last name, treatment plan, insurance and cost details.",
    source: "https://www.hhs.gov/about/news/2019/10/02/dental-practice-pays-10000-settle-social-media-disclosures-of-patients-phi.html",
    sourceName: "HHS announcement",
  },
  {
    who: "Dr. U. Phillip Igbinadolor, D.M.D. & Associates",
    where: "North Carolina",
    year: "2022",
    amount: "$50,000",
    kind: "Civil money penalty",
    what: "A reply to a negative online review included the patient’s health information. The practice also ignored the investigation, which made it worse.",
    source: "https://www.hhs.gov/hipaa/for-professionals/compliance-enforcement/agreements/upi/index.html",
    sourceName: "HHS enforcement page",
  },
  {
    who: "New Vision Dental",
    where: "California",
    year: "2022",
    amount: "$23,000",
    kind: "Settlement",
    what: "Replies to online reviews included patients’ names, treatment and insurance details. The practice also agreed to two years of monitoring.",
    source: "https://www.hhs.gov/hipaa/for-professionals/compliance-enforcement/agreements/new-vision/index.html",
    sourceName: "HHS enforcement page",
  },
  {
    who: "Manasa Health Center",
    where: "New Jersey (psychiatry)",
    year: "2023",
    amount: "$30,000",
    kind: "Settlement",
    what: "Replies to negative Google reviews included private details about four patients.",
    source: "https://www.hipaajournal.com/30000-penatly-disclosing-phi-online-negative-reviews/",
    sourceName: "HIPAA Journal report",
  },
];

export default function Page() {
  return (
    <GuidePage guide={g}>
      <p>
        Most practices reply to reviews to be kind, or to set the record straight. The four practices below did the
        same. Each one ended up paying the US Department of Health and Human Services (HHS), and most also had to
        change how they work under federal watch. None of them meant to share anything private.
      </p>

      <h2>The four cases</h2>
      <div className="case-list">
        {cases.map((c) => (
          <section className="case" key={c.who}>
            <div className="case-amount">
              <b>{c.amount}</b>
              <span>
                {c.kind}, {c.year}
              </span>
            </div>
            <div>
              <h3>{c.who}</h3>
              <p className="case-where">{c.where}</p>
              <p>{c.what}</p>
              <a href={c.source} rel="noopener" target="_blank">
                {c.sourceName} ↗
              </a>
            </div>
          </section>
        ))}
      </div>

      <h2>What these replies had in common</h2>
      <ul>
        <li>
          <strong>They confirmed the reviewer was a patient.</strong> Even “glad your visit went well” does that. Under
          HIPAA, the fact that someone is your patient is private on its own.
        </li>
        <li>
          <strong>They mentioned care, insurance or money.</strong> A treatment, a plan, a bill or a claim, all in
          public.
        </li>
        <li>
          <strong>Most were answers to unhappy reviews.</strong> When a review feels unfair, it’s tempting to explain
          what really happened. That explanation is exactly what gets practices in trouble.
        </li>
        <li>
          <strong>The patient’s own words didn’t help.</strong> A patient can share their own story. That doesn’t give
          the practice permission to add to it.
        </li>
      </ul>

      <h2>How to keep your replies safe</h2>
      <ul>
        <li>Thank people warmly, without saying they’re a patient or mentioning why they came in.</li>
        <li>For complaints, talk about how your office works in general, and invite a private call.</li>
        <li>Never reply in the heat of the moment. Write it, then wait an hour.</li>
        <li>Have a second person, or a tool, check each reply before it goes live.</li>
      </ul>
      <p>
        Not sure what a safe reply looks like? See{" "}
        <Link href="/guides/can-dentists-respond-to-google-reviews">what a dentist can say in a review reply</Link>{" "}
        and{" "}
        <Link href="/guides/reply-to-negative-review-hipaa">five safe replies to negative reviews</Link>.
      </p>
    </GuidePage>
  );
}
