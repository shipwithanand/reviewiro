import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { INDUSTRIES } from "@reviewiro/core";
import { AppShell } from "@/components/inbox/AppShell";
import { requireSession } from "@/lib/auth/session";
import { businessTypeLabel, ruleSummaryFor } from "@/lib/onboarding/options";
import { currentStep, homePath } from "@/lib/onboarding/steps";
import { readOrgSettings } from "@/lib/onboarding/supabase-store";
import { ROLE_LIST } from "@/lib/settings/roles";
import { site } from "@/lib/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Help" };

const STEPS = [
  { title: "A review comes in", text: "When someone leaves a Google review, it shows up here and in your email." },
  { title: "We draft a safe reply", text: "The draft follows your rules, and every word is checked before it can post." },
  { title: "You approve with one tap", text: "Tap Approve in the email or here. Change any words first if you like." },
];

function Question({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="help-q">
      <summary>{q}</summary>
      <div className="help-q-body">{children}</div>
    </details>
  );
}

export default async function HelpPage() {
  const { user, state } = await requireSession();
  if (!state?.businessType || currentStep(state) !== "done") redirect(homePath(state));

  const settings = await readOrgSettings(await createSupabaseServerClient(), state.orgId, user.id);
  const industry = state.businessType;
  const rules = ruleSummaryFor(industry);
  const strict = INDUSTRIES[industry].pack === "strict";
  const isOwner = state.role === "owner";

  return (
    <AppShell businessName={settings.name} userName={user.displayName ?? user.email} active="help">
      <div className="page-wrap">
        <h1 className="page-title">Help</h1>
        <p className="page-lead">Short answers to the questions owners ask most.</p>

        <section aria-labelledby="how-h">
          <h2 className="help-h" id="how-h">
            How Reviewiro works
          </h2>
          <ol className="help-steps">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="help-num" aria-hidden="true">
                  {i + 1}
                </span>
                <strong>{step.title}</strong>
                <span className="muted">{step.text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="rules" className="settings-card help-rules">
          <div className="settings-head">
            <h2 id="rules">What your replies will never say</h2>
            <p className="muted">
              {businessTypeLabel(industry)} rules · <strong>{rules.packLabel}</strong>
            </p>
          </div>
          <div className="help-rule-cols">
            <div>
              <h3 className="ob-section-label">Never</h3>
              <ul className="mini-list">
                {rules.never.map((rule) => (
                  <li key={rule}>
                    <span className="mark mark-no">!</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="ob-section-label">Can</h3>
              <ul className="mini-list">
                {rules.can.map((rule) => (
                  <li key={rule}>
                    <span className="mark mark-yes">✓</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="field-hint">
            {isOwner ? (
              <>
                Wrong kind of business? <Link href="/settings">Change it in Settings</Link>.
              </>
            ) : (
              "The owner can change the kind of business in Settings."
            )}
          </p>
        </section>

        <section aria-labelledby="faq-h">
          <h2 className="help-h" id="faq-h">
            Questions
          </h2>
          <div className="help-q-list">
            <Question q="How do I approve a reply from my email?">
              <p>
                Tap <strong>Approve</strong> in the email. A page opens with the review and the reply. Tap{" "}
                <strong>Approve and post</strong> and you&apos;re done. You don&apos;t need to sign in.
              </p>
            </Question>
            <Question q="Why does the link say it expired or was already used?">
              <p>
                Each Approve link works once, and only for 24 hours. That way an old or forwarded email can&apos;t post a
                reply. If a link has stopped working, open <Link href="/inbox">Reviews</Link> and approve it there.
              </p>
            </Question>
            <Question q="Why was a reply blocked?">
              <p>
                Every reply is checked before it can post, whether we wrote it or you did.{" "}
                {strict
                  ? "For your kind of business, that means nothing that shows the reviewer is a patient or client, like visits, treatments, cases or bills, even if they mentioned it first."
                  : "That means no discounts or gifts for reviews, no links, and no phone number other than yours."}
              </p>
              <p>
                The words that broke a rule are highlighted, with a short reason. Most of the time we offer a safe
                version you can use with one tap.
              </p>
            </Question>
            <Question q={`What does "Needs your words" mean?`}>
              <p>
                We couldn&apos;t write a draft that passes your rules, usually because the review is about something
                private. Tap <strong>Fix the reply</strong>, write a few words, and we&apos;ll check them as you type.
              </p>
            </Question>
            <Question q={`What shows up in "Needs a fix"?`}>
              <p>
                Two things: replies Google didn&apos;t show, and older replies, posted before you joined, that share too
                much. Each one comes with a safe replacement.
              </p>
            </Question>
            <Question q="Can I change a draft before it posts?">
              <p>
                Yes. Tap <strong>Edit</strong>, change any words, and we check them as you type. Nothing posts until
                someone approves it.
              </p>
            </Question>
            <Question q="When do replies post to Google?">
              <p>
                Connecting your Google Business Profile is coming soon. Until then, replies you approve wait in{" "}
                <strong>Replied</strong> and post as soon as Google is connected.
              </p>
            </Question>
            <Question q="Who on my team can do what?">
              <ul className="mini-list">
                {ROLE_LIST.map((r) => (
                  <li key={r.role}>
                    <span className="mark mark-yes">✓</span>
                    <span>
                      <strong>{r.label}.</strong> {r.can}
                    </span>
                  </li>
                ))}
              </ul>
            </Question>
            <Question q="How do I stop the emails?">
              <p>
                Go to <Link href="/settings">Settings</Link> and untick <strong>Email</strong> under &ldquo;Send me new
                reviews by&rdquo;. Each person on your team picks their own.
              </p>
            </Question>
          </div>
        </section>

        <section className="help-contact" aria-labelledby="contact-h">
          <div>
            <h2 id="contact-h">Still stuck?</h2>
            <p>
              Email us and a real person will get back to you.
              {strict ? " Please leave out any patient or client details." : ""}
            </p>
          </div>
          <a className="btn btn-mint" href={`mailto:${site.emails.support}`}>
            Email {site.emails.support}
          </a>
        </section>

        <p className="help-legal muted">
          <a href={`${site.url}/privacy`}>Privacy policy</a> · <a href={`${site.url}/terms`}>Terms</a>
        </p>
      </div>
    </AppShell>
  );
}
