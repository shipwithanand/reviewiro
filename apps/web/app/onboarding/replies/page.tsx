import { redirect } from "next/navigation";
import { OnboardingShell } from "@/components/onboarding/OnboardingShell";
import { RepliesForm } from "@/components/onboarding/RepliesForm";
import { requireSession } from "@/lib/auth/session";
import { canOpenStep, homePath } from "@/lib/onboarding/steps";
import { readOrgSettings } from "@/lib/onboarding/supabase-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function RepliesStepPage() {
  const { user, state } = await requireSession();
  if (!state?.businessType || !canOpenStep(state, "replies")) redirect(homePath(state));

  const settings = await readOrgSettings(await createSupabaseServerClient(), state.orgId, user.id);

  return (
    <OnboardingShell step={2}>
      <RepliesForm
        industry={state.businessType}
        email={user.email}
        defaults={{
          tone: settings.tone,
          // A sensible first sign-off; after setup, whatever they saved (even empty).
          signOff: state.completed ? (settings.signOff ?? "") : (settings.signOff ?? `The ${settings.name} team`),
          phone: settings.phone ?? "",
          inviteCall: state.completed ? settings.phone !== null : true,
          emailAlerts: settings.emailAlerts,
        }}
      />
    </OnboardingShell>
  );
}
