import Link from "next/link";
import { redirect } from "next/navigation";
import { INDUSTRIES } from "@reviewiro/core";
import { OnboardingShell } from "@/components/onboarding/OnboardingShell";
import { requireSession } from "@/lib/auth/session";
import { businessTypeLabel, toneLabel } from "@/lib/onboarding/options";
import { canOpenStep, homePath, INBOX_PATH, ONBOARDING_PATHS } from "@/lib/onboarding/steps";
import { readOrgSettings } from "@/lib/onboarding/supabase-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function SetupDonePage() {
  const { user, state } = await requireSession();
  if (!state || !canOpenStep(state, "done")) redirect(homePath(state));

  const settings = await readOrgSettings(await createSupabaseServerClient(), state.orgId, user.id);
  const firstName = user.displayName?.split(" ")[0];
  const type = settings.businessType;
  const isOwner = state.role === "owner";

  return (
    <OnboardingShell step="done">
      <div className="done">
        <div className="done-icon" aria-hidden="true">
          ✓
        </div>
        <h1>{firstName ? `You're all set, ${firstName}` : "You're all set"}</h1>
        <p className="lead">
          Your reply rules are saved. Once you connect Google, every new review will arrive with a safe draft for you
          to approve.
        </p>

        <div className="done-grid">
          <div className="box">
            <h2 style={{ fontSize: 17 }}>Your setup</h2>
            <dl className="summary">
              <div>
                <dt>Business</dt>
                <dd>{settings.name}</dd>
              </div>
              <div>
                <dt>Business type</dt>
                <dd>
                  {type
                    ? `${businessTypeLabel(type)} · ${INDUSTRIES[type].pack === "strict" ? "strict" : "friendly"} rules`
                    : "Not picked"}
                </dd>
              </div>
              <div>
                <dt>Tone</dt>
                <dd>{toneLabel(settings.tone)}</dd>
              </div>
              <div>
                <dt>Signed as</dt>
                <dd>{settings.signOff ?? "No sign-off"}</dd>
              </div>
              <div>
                <dt>Alerts</dt>
                <dd>{settings.emailAlerts ? "Email" : "Off"}</dd>
              </div>
            </dl>
          </div>

          <div className="box next-step">
            <p className="ob-section-label">Next step</p>
            <h2 style={{ fontSize: 17 }}>Connect your Google Business Profile</h2>
            <p>
              This is how Reviewiro reads new reviews and posts the replies you approve. We&apos;re waiting on Google to
              switch on access for Reviewiro. We&apos;ll email you at <strong>{user.email}</strong> as soon as you can
              connect, and everything you set up here is saved.
            </p>
            <button type="button" className="btn btn-primary btn-block" disabled>
              Connect Google · coming soon
            </button>
          </div>
        </div>

        <div className="done-actions">
          <Link href={INBOX_PATH} className="btn btn-primary">
            Go to your inbox
          </Link>
          {isOwner && (
            <Link href={ONBOARDING_PATHS.business} className="btn btn-ghost">
              Change my answers
            </Link>
          )}
        </div>
      </div>
    </OnboardingShell>
  );
}
