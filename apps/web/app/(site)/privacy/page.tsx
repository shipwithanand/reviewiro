import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Reviewiro collects, why, who we share it with and how to delete it.",
};

export default function PrivacyPage() {
  const { legal, emails } = site;
  return (
    <LegalPage title="Privacy policy" updated={legal.effectiveDate}>
      <p>
        This policy explains what information {legal.entityName} (“Reviewiro”, “we”, “us”) collects when
        you visit reviewiro.com or use the Reviewiro service, how we use it, who we share it with, and the
        choices you have. We’ve tried to write it in plain words.
      </p>

      <div className="callout">
        <strong>The short version.</strong> We use your Google Business Profile data only to draft, check,
        post and confirm replies to your reviews. We don’t sell your data, we don’t use it for ads, and we
        don’t use it to train AI models. You can disconnect Google and delete your account at any time.
      </div>

      <h2>1. Information we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li>Account details: your name, email address and password or Google sign-in.</li>
        <li>Business settings: business type, reply tone, sign-off, business phone number and alert preferences.</li>
        <li>Team details: names and email addresses of teammates you invite.</li>
        <li>Billing details: handled by our payment provider. We don’t store full card numbers.</li>
        <li>Early-access sign-ups: your email address and, if you add them, your business name and type.</li>
        <li>Messages you send us, such as support emails.</li>
      </ul>
      <h3>Information from Google, when you connect your Business Profile</h3>
      <p>
        When you choose to connect Google, you sign in on Google’s own page and approve access. With your
        permission, Reviewiro accesses:
      </p>
      <ul>
        <li>Your basic Google profile (name, email address) to identify your account.</li>
        <li>The Business Profile accounts and locations you manage, so you can pick which ones to use.</li>
        <li>Reviews on those locations, including the reviewer’s public name, rating, text and date.</li>
        <li>Existing replies to those reviews, and the ability to post and update replies you approve.</li>
      </ul>
      <p>
        We store the access token Google gives us in encrypted form, and use it only to perform the actions
        described below.
      </p>
      <h3>Information collected automatically</h3>
      <p>
        Basic technical data such as IP address, browser type and pages visited, used to keep the service
        secure and working. We count page visits with Vercel Web Analytics, which uses no cookies and
        doesn’t identify you. We don’t use advertising trackers.
      </p>
      <h3>The free Google profile check-up</h3>
      <p>
        When you run the check-up, we look up the business’s public Google profile and its website for that one
        visit and don’t keep what we find. To limit use, we keep a one-way scrambled version of your IP address and
        the time. Replies you paste into the reply check are checked in your browser and never sent to us. If you
        join early access from the check-up, we also keep the Google ID of the business you checked and whether you
        asked for a re-check link.
      </p>

      <h2>2. How we use information</h2>
      <ul>
        <li>To draft replies to your reviews in the tone you choose.</li>
        <li>To check every reply against the privacy and content rules for your type of business.</li>
        <li>To send you approval emails and alerts, and to post replies only after you or your teammate approves.</li>
        <li>To confirm that Google published a reply, and tell you if it was held.</li>
        <li>To review replies you posted in the past and point out ones that may reveal private details.</li>
        <li>To provide support, keep the service secure, prevent abuse and meet legal obligations.</li>
      </ul>

      <h2>3. Google user data</h2>
      <p>
        Reviewiro’s use and transfer of information received from Google APIs to any other app will adhere
        to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements. In particular:
      </p>
      <ul>
        <li>We use Google user data only to provide and improve the user-facing features described in this policy.</li>
        <li>We don’t sell Google user data or use it for advertising, including retargeting or personalized ads.</li>
        <li>We don’t use Google user data to train or improve general AI or machine learning models.</li>
        <li>
          We transfer Google user data to others only as needed to run the service (see section 4), to comply
          with law, or as part of a merger or sale with notice to you.
        </li>
        <li>
          People at Reviewiro don’t read your Google user data unless you ask us to (for example, for support),
          it’s needed for security or abuse investigations, or the law requires it.
        </li>
      </ul>

      <h2>4. Who we share information with</h2>
      <p>We share information only with service providers that help us run Reviewiro, under contracts that limit how they can use it:</p>
      <ul>
        <li>Hosting and database (Vercel, Supabase).</li>
        <li>An AI provider (Anthropic) that writes reply drafts from the review text and your settings. It is not permitted to use this data to train its models.</li>
        <li>Email delivery (Resend) for approval emails and alerts.</li>
        <li>Payments (our payment processor) for subscriptions.</li>
        <li>Google, when we post a reply you approved to your Business Profile.</li>
      </ul>
      <p>We don’t sell personal information and we don’t share it for cross-context advertising.</p>

      <h2>5. How long we keep information</h2>
      <p>
        We keep your information while your account is open. If you disconnect Google, we stop accessing your
        Business Profile and delete the stored Google token right away. If you delete your account, we delete
        your account data, including stored reviews and drafts, within 30 days, except for limited records we
        must keep for legal, tax or security reasons. Replies already posted to Google stay on Google until you
        remove them there.
      </p>

      <h2>6. How we protect information</h2>
      <p>
        We encrypt data in transit and encrypt Google tokens at rest. Access to your organization’s data is
        limited to your account and your teammates, and to the few people at Reviewiro who need it to run the
        service. No system is perfectly secure, but we work hard to protect your data and will tell you
        promptly if a breach affects you.
      </p>

      <h2>7. Your choices and rights</h2>
      <ul>
        <li>See, correct or download the information we hold about you.</li>
        <li>Disconnect Google at any time from your settings or from your Google account’s security page.</li>
        <li>Delete your account, and the data we hold, at any time.</li>
        <li>Opt out of non-essential emails.</li>
      </ul>
      <p>
        To make a request, email <a href={`mailto:${emails.privacy}`}>{emails.privacy}</a>. Depending on where
        you live, you may have extra rights under local law, and we’ll honor them.
      </p>

      <h2>8. Reviewers and patients</h2>
      <p>
        Reviews are written by members of the public. We process the public review content on behalf of the
        business that received it, only to help that business reply. If you wrote a review and have a question
        about it, please contact the business, or email us and we’ll help where we can.
      </p>

      <h2>9. Children</h2>
      <p>Reviewiro is for businesses and isn’t meant for children under 16. We don’t knowingly collect their information.</p>

      <h2>10. Changes to this policy</h2>
      <p>
        If we make important changes, we’ll update the date above and tell account holders by email before
        the change takes effect.
      </p>

      <h2>11. Contact us</h2>
      <p>
        {legal.entityName}
        <br />
        {legal.mailingAddress}
        <br />
        <a href={`mailto:${emails.privacy}`}>{emails.privacy}</a>
      </p>
    </LegalPage>
  );
}
