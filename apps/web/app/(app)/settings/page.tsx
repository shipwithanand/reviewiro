import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/inbox/AppShell";
import { AlertsForm } from "@/components/settings/AlertsForm";
import { BusinessSettingsForm } from "@/components/settings/BusinessSettingsForm";
import { ReplyStyleForm } from "@/components/settings/ReplyStyleForm";
import { requireSession } from "@/lib/auth/session";
import { businessTypeLabel, ruleSummaryFor, toneLabel } from "@/lib/onboarding/options";
import { currentStep, homePath } from "@/lib/onboarding/steps";
import { readOrgSettings } from "@/lib/onboarding/supabase-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { roleLabel } from "@/lib/settings/roles";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, state } = await requireSession();
  if (!state?.businessType || currentStep(state) !== "done") redirect(homePath(state));

  const settings = await readOrgSettings(await createSupabaseServerClient(), state.orgId, user.id);
  const isOwner = state.role === "owner";
  const industry = state.businessType;

  return (
    <AppShell businessName={settings.name} userName={user.displayName ?? user.email} active="settings">
      <div className="page-wrap">
        <h1 className="page-title">Settings</h1>
        <p className="page-lead">
          {isOwner
            ? "Change your business details, how replies sound, and how we reach you."
            : "Your email alerts and account. The owner looks after the business details."}
        </p>

        <section className="settings-card" aria-labelledby="business-h">
          <div className="settings-head">
            <h2 id="business-h">Your business</h2>
            <p className="muted">The kind of business sets the rules every reply follows.</p>
          </div>
          {isOwner ? (
            <BusinessSettingsForm name={settings.name} type={industry} />
          ) : (
            <dl className="summary">
              <div>
                <dt>Business</dt>
                <dd>{settings.name}</dd>
              </div>
              <div>
                <dt>Kind of business</dt>
                <dd>{businessTypeLabel(industry)}</dd>
              </div>
              <div>
                <dt>Rules</dt>
                <dd>{ruleSummaryFor(industry).packLabel}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className="settings-card" aria-labelledby="replies-h">
          <div className="settings-head">
            <h2 id="replies-h">How replies sound</h2>
            <p className="muted">Your rules always apply, whatever tone you choose.</p>
          </div>
          {isOwner ? (
            <ReplyStyleForm
              industry={industry}
              defaults={{
                tone: settings.tone,
                signOff: settings.signOff ?? "",
                phone: settings.phone ?? "",
                inviteCall: settings.phone !== null,
              }}
            />
          ) : (
            <dl className="summary">
              <div>
                <dt>Tone</dt>
                <dd>{toneLabel(settings.tone)}</dd>
              </div>
              <div>
                <dt>Sign-off</dt>
                <dd>{settings.signOff ?? "None"}</dd>
              </div>
              <div>
                <dt>Phone for unhappy reviewers</dt>
                <dd>{settings.phone ?? "Not used"}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className="settings-card" aria-labelledby="alerts-h">
          <div className="settings-head">
            <h2 id="alerts-h">Send me new reviews by</h2>
            <p className="muted">Just for you. Teammates pick their own.</p>
          </div>
          <AlertsForm email={user.email} emailAlerts={settings.emailAlerts} />
        </section>

        <section className="settings-card" aria-labelledby="account-h">
          <div className="settings-head">
            <h2 id="account-h">Your account</h2>
          </div>
          <dl className="summary">
            {user.displayName && (
              <div>
                <dt>Name</dt>
                <dd>{user.displayName}</dd>
              </div>
            )}
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{roleLabel(state.role)}</dd>
            </div>
          </dl>
          <form action="/auth/sign-out" method="post" className="settings-save">
            <button type="submit" className="btn btn-ghost">
              Sign out
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
