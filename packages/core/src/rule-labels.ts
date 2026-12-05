/**
 * Short names for the rules, for the checklist beside the reply editor
 * ("No billing or insurance ✓"). Safe in the browser.
 */

import type { CheckReplyResult } from "./check-reply";
import { type Industry, ruleGroupsFor } from "./industries";
import type { RuleGroup } from "./industries";

export interface RuleLabel {
  /** Matches ReplyIssue.rule. */
  rule: string;
  label: string;
  group: RuleGroup;
}

// Industry rules first: they're the ones owners came for.
const LABELS: RuleLabel[] = [
  { rule: "health-treatment", label: "No treatments or procedures", group: "health" },
  { rule: "health-visit", label: "Doesn't confirm a visit", group: "health" },
  { rule: "health-billing", label: "No billing or insurance", group: "health" },
  { rule: "staff-names", label: "No staff names tied to care", group: "health" },
  { rule: "professional-matter", label: "No case or work details", group: "professional" },
  { rule: "professional-fees", label: "No fees or billing", group: "professional" },
  { rule: "promotions", label: "No discounts or offers", group: "all" },
  { rule: "review-incentives", label: "No asking to change a review", group: "all" },
  { rule: "links", label: "No links or email addresses", group: "all" },
  { rule: "phone-numbers", label: "Only your own phone number", group: "all" },
  { rule: "arguing", label: "Calm, no arguing", group: "all" },
];

export function ruleLabelsFor(industry: Industry): RuleLabel[] {
  const groups = ruleGroupsFor(industry);
  return LABELS.filter((label) => groups.includes(label.group));
}

export type RuleState = "pass" | "warn" | "block";

/** Each rule for this industry, and whether the reply passes it. */
export function ruleStates(industry: Industry, check: CheckReplyResult): (RuleLabel & { state: RuleState })[] {
  return ruleLabelsFor(industry).map((label) => {
    const found = check.issues.filter((issue) => issue.rule === label.rule);
    const state: RuleState = found.some((i) => i.severity === "block") ? "block" : found.length ? "warn" : "pass";
    return { ...label, state };
  });
}
