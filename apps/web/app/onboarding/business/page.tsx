import { redirect } from "next/navigation";
import { BusinessForm } from "@/components/onboarding/BusinessForm";
import { OnboardingShell } from "@/components/onboarding/OnboardingShell";
import { requireSession } from "@/lib/auth/session";
import { canOpenStep, homePath } from "@/lib/onboarding/steps";
import { readOrgSettings } from "@/lib/onboarding/supabase-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function BusinessStepPage() {
  const { user, state, signUpBusinessName } = await requireSession();
  if (!canOpenStep(state, "business")) redirect(homePath(state));

  const settings = state ? await readOrgSettings(await createSupabaseServerClient(), state.orgId, user.id) : null;

  return (
    <OnboardingShell step={1}>
      <BusinessForm
        defaultName={settings?.name ?? signUpBusinessName ?? ""}
        defaultType={settings?.businessType ?? null}
      />
    </OnboardingShell>
  );
}
