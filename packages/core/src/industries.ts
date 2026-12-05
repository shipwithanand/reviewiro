/**
 * The business type picked during onboarding decides which rules apply.
 *
 * - strict: regulated businesses, where a careless reply can reveal private
 *   details about a patient or client.
 * - friendly: everyone else.
 *
 * The keys match the business_type enum in the database exactly
 * (apps/web/lib/onboarding/types-match.ts fails to compile if they drift).
 */

export type RulePack = "strict" | "friendly";

/** Rule groups. "health" and "professional" make up the strict pack. */
export type RuleGroup = "all" | "health" | "professional";

export const INDUSTRIES = {
  dental: { label: "Dental", pack: "strict", group: "health" },
  medical: { label: "Medical", pack: "strict", group: "health" },
  vet: { label: "Veterinary", pack: "strict", group: "health" },
  law: { label: "Law", pack: "strict", group: "professional" },
  accounting: { label: "Accounting", pack: "strict", group: "professional" },
  restaurant: { label: "Restaurant", pack: "friendly", group: "all" },
  retail: { label: "Retail", pack: "friendly", group: "all" },
  home_services: { label: "Home services", pack: "friendly", group: "all" },
  other: { label: "Other", pack: "friendly", group: "all" },
} as const satisfies Record<string, { label: string; pack: RulePack; group: RuleGroup }>;

export type Industry = keyof typeof INDUSTRIES;

export function rulePackFor(industry: Industry): RulePack {
  return INDUSTRIES[industry].pack;
}

/** The rule groups that apply to an industry: "all" plus its own group. */
export function ruleGroupsFor(industry: Industry): RuleGroup[] {
  const group = INDUSTRIES[industry].group;
  return group === "all" ? ["all"] : ["all", group];
}
