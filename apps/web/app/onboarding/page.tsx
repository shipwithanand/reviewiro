import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { homePath } from "@/lib/onboarding/steps";

/** Sends a signed-in person to the step they're on. */
export default async function OnboardingPage() {
  const { state } = await requireSession();
  redirect(homePath(state));
}
