/**
 * The choices offered during onboarding, in plain words. The keys are the
 * same as the database enums and @reviewiro/core (see types-match.ts).
 */

import { INDUSTRIES, type Industry, type ReplyTone, type RuleGroup } from "@reviewiro/core";

export interface BusinessTypeOption {
  value: Industry;
  label: string;
  /** One line under the label. */
  note: string;
}

/** In the order shown: strict ones first, then friendly. */
export const BUSINESS_TYPES: BusinessTypeOption[] = [
  { value: "dental", label: "Dental", note: "Patient privacy rules" },
  { value: "medical", label: "Medical clinic", note: "Patient privacy rules" },
  { value: "vet", label: "Veterinary", note: "Client privacy rules" },
  { value: "law", label: "Law firm", note: "Client confidentiality" },
  { value: "accounting", label: "Accounting", note: "Client confidentiality" },
  { value: "restaurant", label: "Restaurant or café", note: "Friendly, can name dishes" },
  { value: "retail", label: "Shop or retail", note: "Friendly, can name products" },
  { value: "home_services", label: "Home services", note: "Friendly, can name the job" },
  { value: "other", label: "Something else", note: "Friendly, general" },
];

export function businessTypeLabel(value: Industry): string {
  return BUSINESS_TYPES.find((option) => option.value === value)?.label ?? INDUSTRIES[value].label;
}

export interface RuleSummary {
  /** "Strict · privacy first" or "Friendly". */
  packLabel: string;
  never: string[];
  can: string[];
  example: string;
}

const EVERYONE_NEVER = ["Offer discounts or gifts for reviews", "Add links or other phone numbers"];

const SUMMARIES: Record<RuleGroup, RuleSummary> = {
  health: {
    packLabel: "Strict · privacy first",
    never: [
      "Use the reviewer's name",
      "Confirm someone is a patient",
      "Mention treatments or care received",
      "Mention visits, dates, billing or insurance",
    ],
    can: ["Thank them warmly for the feedback", "Invite unhappy reviewers to call the office privately"],
    example:
      "Thank you for sharing this! Our team works hard to make everyone feel calm and comfortable, and it means a lot to hear that came through.",
  },
  professional: {
    packLabel: "Strict · privacy first",
    never: [
      "Use the reviewer's name",
      "Confirm someone is a client",
      "Mention cases, matters or results",
      "Mention fees, bills or payments",
    ],
    can: ["Thank them warmly for the feedback", "Invite unhappy reviewers to call the office privately"],
    example:
      "Thank you for taking the time to write this. Our team works hard every day, and we truly appreciate your kind words.",
  },
  all: {
    packLabel: "Friendly",
    never: [...EVERYONE_NEVER, "Argue with a customer"],
    can: [
      "Thank them by name",
      "Mention what they loved, like a dish, product or job",
      "Invite unhappy customers to call you",
    ],
    example: "Thank you so much for coming in! We're thrilled you enjoyed it, and we can't wait to see you again.",
  },
};

export function ruleSummaryFor(industry: Industry): RuleSummary {
  return SUMMARIES[INDUSTRIES[industry].group];
}

export interface ToneOption {
  value: ReplyTone;
  label: string;
  note: string;
}

export const TONES: ToneOption[] = [
  { value: "warm", label: "Warm and friendly", note: "Like your front desk on a good day" },
  { value: "professional", label: "Professional", note: "Polite and polished" },
  { value: "brief", label: "Short", note: "One or two sentences" },
];

export function toneLabel(value: ReplyTone): string {
  return TONES.find((option) => option.value === value)?.label ?? value;
}
