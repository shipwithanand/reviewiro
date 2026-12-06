import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using Reviewiro.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const { legal, emails } = site;
  return (
    <LegalPage title="Terms of service" updated={legal.effectiveDate}>
      <p>
        These terms are an agreement between you (or the business you represent) and {legal.entityName}{" "}(“Reviewiro”, “we”, “us”) for using reviewiro.com and the Reviewiro service. By creating an account or
        using the service, you agree to them.
      </p>

      <h2>1. The service</h2>
      <p>
        Reviewiro drafts replies to reviews on your Google Business Profile, checks them against content and
        privacy rules, and posts the replies you approve. Features may change as we improve the service, and
        we’ll tell you about changes that matter.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You must be at least 18 and able to act for the business you sign up.</li>
        <li>You may only connect Google Business Profiles you’re authorized to manage.</li>
        <li>Keep your sign-in secure. You’re responsible for activity on your account, including your teammates’.</li>
      </ul>

      <h2>3. You approve every reply</h2>
      <p>
        Replies are posted only after you or a teammate you authorized approves them. You are responsible for
        the replies you approve. Our rule checks are designed to catch common mistakes, such as mentioning a
        patient’s treatment or bill, but they can’t catch everything.
      </p>
      <div className="callout">
        <strong>Not legal advice.</strong> Reviewiro is a software tool. It doesn’t provide legal, medical or
        compliance advice, and using it doesn’t by itself make you compliant with any law, such as HIPAA.
        Talk to your own advisor about your obligations.
      </div>

      <h2>4. Acceptable use</h2>
      <p>Don’t use Reviewiro to:</p>
      <ul>
        <li>Post false, misleading, abusive or unlawful content.</li>
        <li>Offer incentives for reviews or otherwise break Google’s policies.</li>
        <li>Access accounts or data you’re not allowed to.</li>
        <li>Interfere with, copy or reverse engineer the service.</li>
      </ul>

      <h2>5. Google</h2>
      <p>
        Reviewiro works with Google Business Profile through Google’s official APIs. Your use of Google is also
        governed by Google’s terms. Google may hold or remove replies under its own policies; we’ll tell you
        when that happens, but we don’t control Google’s decisions. Reviewiro is not affiliated with or endorsed
        by Google.
      </p>

      <h2>6. Your content and data</h2>
      <p>
        You own your business content and the replies you approve. You give us permission to use it only to run
        the service for you. How we handle personal information is described in our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>7. Plans, trials and billing</h2>
      <ul>
        <li>Paid plans are billed per location, monthly or yearly, in advance.</li>
        <li>Trials last 14 days and don’t need a card. When a trial ends, you can pick a plan or move to Free.</li>
        <li>You can cancel any time. Your plan stays active to the end of the period you paid for. We don’t refund partial periods unless the law requires it.</li>
        <li>We may change prices with at least 30 days’ notice by email.</li>
      </ul>

      <h2>8. Ending the service</h2>
      <p>
        You can delete your account at any time. We may suspend or close accounts that break these terms or
        put others at risk, and will give notice where we reasonably can.
      </p>

      <h2>9. Disclaimers</h2>
      <p>
        The service is provided “as is”. We work hard to keep it reliable and accurate, but we don’t promise it
        will be uninterrupted or error-free, or that every risky phrase will be caught.
      </p>

      <h2>10. Limit of liability</h2>
      <p>
        To the extent the law allows, Reviewiro is not liable for indirect or consequential losses, and our
        total liability for any claim is limited to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>11. Changes to these terms</h2>
      <p>
        We may update these terms. If a change is significant, we’ll email account holders at least 30 days
        before it takes effect.
      </p>

      <h2>12. Governing law</h2>
      <p>These terms are governed by the laws of the State of {legal.governingState}, USA.</p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms? Email <a href={`mailto:${emails.hello}`}>{emails.hello}</a>.
      </p>
    </LegalPage>
  );
}
