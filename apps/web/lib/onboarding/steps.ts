/**
 * Where a signed-in person belongs. One place decides, so the sign-in
 * callback, the onboarding pages and the proxy all agree.
 *
 *   no organization yet      → /onboarding/business
 *   business type not picked → /onboarding/business
 *   setup not finished       → /onboarding/replies
 *   done                     → /inbox
 */

import type { Industry } from "@reviewiro/core";

export type MemberRole = "owner" | "approver" | "suggester";

export interface OnboardingState {
  orgId: string;
  role: MemberRole;
  businessType: Industry | null;
  completed: boolean;
}

export const ONBOARDING_PATHS = {
  business: "/onboarding/business",
  replies: "/onboarding/replies",
  done: "/onboarding/done",
} as const;

export type OnboardingStep = keyof typeof ONBOARDING_PATHS;

export function currentStep(state: OnboardingState | null): OnboardingStep {
  if (!state) return "business";
  // Teammates join an organization that is already set up.
  if (state.role !== "owner") return "done";
  if (!state.businessType) return "business";
  if (!state.completed) return "replies";
  return "done";
}

/** Can this person open this step? Owners can go back to earlier steps to change answers. */
export function canOpenStep(state: OnboardingState | null, step: OnboardingStep): boolean {
  if (state && state.role !== "owner") return step === "done";
  const order: OnboardingStep[] = ["business", "replies", "done"];
  return order.indexOf(step) <= order.indexOf(currentStep(state));
}

export const INBOX_PATH = "/inbox";

export function homePath(state: OnboardingState | null): string {
  const step = currentStep(state);
  return step === "done" ? INBOX_PATH : ONBOARDING_PATHS[step];
}
