/**
 * The live preview on the "How should your replies sound?" step: one happy
 * and one unhappy example review, with the kind of reply Reviewiro would
 * draft for the chosen business type, tone, sign-off and phone.
 *
 * These are fixed examples, not AI drafts, so the step works with no API key.
 * preview.test.ts runs every combination through checkReply().
 */

import { INDUSTRIES, type Industry, type ReplyTone, type RuleGroup } from "@reviewiro/core";

export interface PreviewReview {
  name: string;
  stars: number;
  text: string;
}

export interface PreviewPair {
  review: PreviewReview;
  reply: string;
  /** What the rules kept out, for the small green line under the reply. */
  safeNote: string;
}

export interface Preview {
  happy: PreviewPair;
  unhappy: PreviewPair;
}

export interface PreviewSettings {
  industry: Industry;
  tone: ReplyTone;
  signOff?: string | null;
  phone?: string | null;
  inviteCall?: boolean;
}

const HAPPY_REVIEWS: Record<Industry, PreviewReview> = {
  dental: { name: "Sarah M.", stars: 5, text: "Dr. Patel was so gentle with my crown replacement." },
  medical: { name: "Sarah M.", stars: 5, text: "Dr. Okafor finally figured out my migraines. So grateful." },
  vet: { name: "Sarah M.", stars: 5, text: "They took such good care of Biscuit after his surgery." },
  law: { name: "Sarah M.", stars: 5, text: "Got me a great settlement after my accident." },
  accounting: { name: "Sarah M.", stars: 5, text: "They sorted out my back taxes in two weeks." },
  restaurant: { name: "Sarah M.", stars: 5, text: "Best pancakes in town, and the staff are so cheerful!" },
  retail: { name: "Sarah M.", stars: 5, text: "Found the perfect birthday gift here." },
  home_services: { name: "Sarah M.", stars: 5, text: "The crew fixed our leaking roof in one afternoon." },
  other: { name: "Sarah M.", stars: 5, text: "Friendly people and great service. Highly recommend!" },
};

const UNHAPPY_REVIEWS: Record<RuleGroup, PreviewReview> = {
  health: { name: "James K.", stars: 2, text: "Waited 40 minutes, then a surprise bill my insurance didn't cover." },
  professional: { name: "James K.", stars: 2, text: "Nobody returned my calls for a week, and the invoice was higher than quoted." },
  all: { name: "James K.", stars: 2, text: "Waited 40 minutes and nobody said sorry." },
};

const HAPPY_REPLIES: Record<RuleGroup, Record<ReplyTone, (firstName: string) => string>> = {
  health: {
    warm: () =>
      "Thank you so much for sharing this! Our team works hard to make everyone feel calm and comfortable, and it means a lot to hear that came through.",
    professional: () => "Thank you for your kind words. We appreciate you taking the time to share your feedback.",
    brief: () => "Thank you for the kind words. It means a lot to our team.",
  },
  professional: {
    warm: () =>
      "Thank you so much for taking the time to write this! Our team works hard every day, and it means a lot to hear that.",
    professional: () => "Thank you for your kind words. We appreciate you taking the time to share your feedback.",
    brief: () => "Thank you for the kind words. It means a lot to our team.",
  },
  all: {
    warm: (name) =>
      `Thank you so much, ${name}! It makes our day to hear this, and we can't wait to see you again soon.`,
    professional: (name) => `Thank you, ${name}. We appreciate you taking the time to share your feedback.`,
    brief: (name) => `Thanks so much, ${name}! We're glad you're happy.`,
  },
};

function unhappyReply(group: RuleGroup, tone: ReplyTone, phone: string | null): string {
  const whoToCall = group === "all" ? "us" : "our office manager";
  const call = phone ? `Please call ${whoToCall} at ${phone}.` : `Please call ${whoToCall} so we can talk.`;
  switch (tone) {
    case "warm":
      return `We're sorry to hear about this experience. We'd like to understand what happened. ${call}`;
    case "professional":
      return `Thank you for sharing this. We take feedback like this seriously and would like to learn more. ${call}`;
    case "brief":
      return `We're sorry to hear this. ${call}`;
  }
}

function withSignOff(reply: string, signOff: string | null | undefined): string {
  const trimmed = signOff?.trim();
  return trimmed ? `${reply}\n${trimmed}` : reply;
}

export function buildPreview(settings: PreviewSettings): Preview {
  const group = INDUSTRIES[settings.industry].group;
  const phone = settings.inviteCall === false ? null : settings.phone?.trim() || null;
  const happyReview = HAPPY_REVIEWS[settings.industry];
  const firstName = happyReview.name.split(" ")[0]!;
  const strict = group !== "all";

  return {
    happy: {
      review: happyReview,
      reply: withSignOff(HAPPY_REPLIES[group][settings.tone](firstName), settings.signOff),
      safeNote: strict
        ? `No name · nothing about the ${group === "health" ? "treatment" : "case"} · doesn't confirm a ${
            group === "health" ? "patient" : "client"
          }`
        : "Warm and specific · no offers or links",
    },
    unhappy: {
      review: UNHAPPY_REVIEWS[group],
      reply: withSignOff(unhappyReply(group, settings.tone, phone), settings.signOff),
      safeNote: strict
        ? `No ${group === "health" ? "billing or insurance" : "fee or case"} details · moved to a private call`
        : "Calm, no arguing · moved to a call",
    },
  };
}
