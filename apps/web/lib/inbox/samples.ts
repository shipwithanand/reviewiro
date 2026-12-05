/**
 * Sample reviews for trying the inbox before Google is connected. Only used
 * when REVIEWIRO_SAMPLE_REVIEWS=1 (npm run dev:fake sets it). Never in a real
 * account.
 *
 * Every sample draft passes checkReply() except the ones marked `blocked`,
 * which show what an AI draft that needs a person looks like. samples.test.ts
 * keeps it that way.
 */

import { type Industry, ruleGroupsFor } from "@reviewiro/core";

export interface SampleReview {
  name: string | null;
  stars: number;
  text: string | null;
  /** Hours ago. */
  age: number;
  location: 0 | 1;
  draft: string;
  /** This AI draft is meant to fail the checker. */
  blocked?: boolean;
  /** Ask for approval by email, as a new review would. */
  email?: boolean;
}

export interface SampleFix {
  name: string;
  stars: number;
  text: string;
  age: number;
  location: 0 | 1;
  /** Held: what we posted (passed our checker, but Google held it). Risky: the old reply on Google. */
  sent: string;
  reason: string;
  suggestion: string;
}

export interface SampleReplied {
  name: string;
  stars: number;
  text: string;
  age: number;
  location: 0 | 1;
  reply: string;
  state: "approved" | "live" | "had_reply";
}

export interface SampleSet {
  locations: [string, string];
  needsReply: SampleReview[];
  held: SampleFix[];
  risky: SampleFix[];
  replied: SampleReplied[];
}

/** Fills in {call} with the business's own number, or a plain "call our office". */
export function fillSample(text: string, phone: string | null): string {
  return text.replace("{call}", phone ? `please call our office at ${phone}` : "please call our office");
}

const HEALTH: SampleSet = {
  locations: ["Oak St", "5th Ave"],
  needsReply: [
    {
      name: "Sarah M.",
      stars: 5,
      text: "Dr. Patel was so gentle with my crown replacement. I was nervous because of my last dentist but the whole team made me feel calm and explained everything. Highly recommend!",
      age: 2,
      location: 0,
      draft:
        "Thank you so much for taking the time to share this! Our team works hard to make everyone feel calm and unhurried, and it means a lot to hear that came through.",
      email: true,
    },
    {
      name: "James K.",
      stars: 2,
      text: "Waited 40 minutes past my appointment and then got surprised by a bill my insurance didn't cover. Not coming back.",
      age: 5,
      location: 1,
      draft: "Thank you for sharing this, and we're sorry to hear it fell short. We'd like to talk it through, so {call} and ask for the office manager.",
      email: true,
    },
    {
      name: "Linda O.",
      stars: 5,
      text: "Brought my 6 year old for his first cleaning. They were amazing with him!",
      age: 26,
      location: 0,
      draft: "Thank you for the kind words! Helping everyone feel at ease is what we care about most, and this made our day.",
    },
    {
      name: "Marcus T.",
      stars: 4,
      text: "Front desk was friendly and parking was easy. Booking online was a little confusing.",
      age: 50,
      location: 1,
      draft: "Thank you for the thoughtful feedback! We're glad the front desk made things easy, and we'll share your note about online booking with the team.",
    },
    {
      name: "David P.",
      stars: 3,
      text: "Good care but parking is hard to find on busy days.",
      age: 54,
      location: 0,
      draft: "Thank you for the feedback, and we're sorry parking was a hassle. If you'd like to talk it through, {call}.",
    },
    {
      name: "Nina R.",
      stars: 5,
      text: "Quick visit and a really friendly hygienist.",
      age: 74,
      location: 1,
      draft: "Thanks Nina! So glad your cleaning went quickly. See you at your next visit!",
      blocked: true,
    },
    {
      name: null,
      stars: 1,
      text: "Worst experience ever.",
      age: 78,
      location: 0,
      draft: "We're sorry to hear this, and we'd like to understand what happened. If you're willing, {call} so we can talk it through.",
    },
  ],
  held: [
    {
      name: "Tom W.",
      stars: 5,
      text: "Best office in town. Everyone should go here!",
      age: 50,
      location: 1,
      sent: "Thanks Tom! Tell your friends and family about us, we'd love to meet them too!",
      reason: "Google didn't publish this reply. It may have looked like an ad.",
      suggestion: "Thanks so much, we really appreciate you taking the time to share this.",
    },
  ],
  risky: [
    {
      name: "Maria L.",
      stars: 5,
      text: "Love my new implant, thanks Dr. Shah!",
      age: 24 * 240,
      location: 0,
      sent: "Thanks Maria! So glad your implant healed well. See you at your follow-up.",
      reason: "Names a treatment and a follow-up visit.",
      suggestion: "Thank you so much! It means a lot to our team.",
    },
    {
      name: "David R.",
      stars: 2,
      text: "They charged me for a filling my insurance should cover.",
      age: 24 * 245,
      location: 1,
      sent: "Hi David, we submitted your claim to Delta Dental twice. Please call billing.",
      reason: "Mentions insurance and billing details.",
      suggestion: "We're sorry for the frustration. We'd like to help, so {call}.",
    },
  ],
  replied: [
    {
      name: "Aisha N.",
      stars: 5,
      text: "Friendly, on time and very clean.",
      age: 30,
      location: 0,
      reply: "Thank you so much for the kind words! It means a lot to our whole team.",
      state: "approved",
    },
    {
      name: "Ben C.",
      stars: 5,
      text: "Couldn't ask for a nicer team.",
      age: 120,
      location: 1,
      reply: "Thank you! We really appreciate you taking the time to share this.",
      state: "live",
    },
    {
      name: "Grace H.",
      stars: 4,
      text: "Great people, easy to book.",
      age: 24 * 200,
      location: 0,
      reply: "Thank you, Grace!",
      state: "had_reply",
    },
  ],
};

const PROFESSIONAL: SampleSet = {
  locations: ["Downtown", "Northside"],
  needsReply: [
    {
      name: "Rachel B.",
      stars: 5,
      text: "They got my divorce settled in three months. I can finally move on. Can't thank them enough!",
      age: 3,
      location: 0,
      draft: "Thank you so much for taking the time to share this! Our team works hard to be clear, kind and responsive, and it means a lot to hear that.",
      email: true,
    },
    {
      name: "Victor G.",
      stars: 2,
      text: "The fees were much higher than they told me up front.",
      age: 7,
      location: 1,
      draft: "Thank you for the feedback, and we're sorry to hear it fell short. We'd like to talk it through, so {call}.",
      email: true,
    },
    {
      name: "Hannah P.",
      stars: 5,
      text: "Responsive, professional and easy to talk to.",
      age: 30,
      location: 0,
      draft: "Thank you for the kind words! Being responsive and easy to talk to matters a lot to us.",
    },
    {
      name: "Omar S.",
      stars: 4,
      text: "Good advice. The office is a little hard to find.",
      age: 52,
      location: 1,
      draft: "Thank you for the thoughtful feedback! We'll look at ways to make the office easier to find.",
    },
    {
      name: "Lena W.",
      stars: 5,
      text: "They won my custody hearing!",
      age: 75,
      location: 0,
      draft: "Thanks Lena! So happy we won your custody case.",
      blocked: true,
    },
  ],
  held: [
    {
      name: "Tom W.",
      stars: 5,
      text: "Highly recommend this firm.",
      age: 50,
      location: 1,
      sent: "Thanks Tom! Tell your friends and family about us, we'd love to help them too!",
      reason: "Google didn't publish this reply. It may have looked like an ad.",
      suggestion: "Thanks so much, we really appreciate you taking the time to share this.",
    },
  ],
  risky: [
    {
      name: "John D.",
      stars: 5,
      text: "Best lawyers in the city.",
      age: 24 * 240,
      location: 0,
      sent: "Thanks John! Glad we could get your DUI charge dropped.",
      reason: "Talks about the person's case.",
      suggestion: "Thank you so much! It means a lot to our team.",
    },
  ],
  replied: [
    {
      name: "Aisha N.",
      stars: 5,
      text: "Clear and kind from start to finish.",
      age: 30,
      location: 0,
      reply: "Thank you so much for the kind words! It means a lot to our whole team.",
      state: "approved",
    },
    {
      name: "Ben C.",
      stars: 5,
      text: "Very professional.",
      age: 120,
      location: 1,
      reply: "Thank you! We really appreciate you taking the time to share this.",
      state: "live",
    },
  ],
};

const FRIENDLY: SampleSet = {
  locations: ["Main St", "Riverside"],
  needsReply: [
    {
      name: "Priya K.",
      stars: 5,
      text: "Best pancakes in town, and the staff are always so cheerful!",
      age: 2,
      location: 0,
      draft: "Thank you so much, Priya! Pancakes and good company are our favorite way to start the day. The whole team is smiling.",
      email: true,
    },
    {
      name: "Ken L.",
      stars: 2,
      text: "Waited 30 minutes for a table and my eggs were cold.",
      age: 6,
      location: 1,
      draft: "Thank you for telling us, Ken, and we're sorry the wait was long and your eggs weren't right. We'd like to make it better, so {call}.",
      email: true,
    },
    {
      name: "Maya F.",
      stars: 5,
      text: "Great coffee and the friendliest people.",
      age: 28,
      location: 0,
      draft: "Thank you, Maya! We'll pass this on to the team. It really made our day.",
    },
    {
      name: "Luis A.",
      stars: 4,
      text: "Lovely spot. A bit noisy at lunch.",
      age: 50,
      location: 1,
      draft: "Thanks so much, Luis! Lunch does get lively. We're glad you enjoyed it and we'll keep the noise in mind.",
    },
    {
      name: "Dana E.",
      stars: 5,
      text: "My new favorite brunch place.",
      age: 76,
      location: 0,
      draft: "Thanks Dana! Show this review next time for 10% off your order!",
      blocked: true,
    },
  ],
  held: [
    {
      name: "Tom W.",
      stars: 5,
      text: "Amazing food, everyone should go!",
      age: 50,
      location: 1,
      sent: "Thanks Tom! Tell your friends and family about us, we'd love to meet them too!",
      reason: "Google didn't publish this reply. It may have looked like an ad.",
      suggestion: "Thanks so much, Tom! We really appreciate you taking the time to share this.",
    },
  ],
  risky: [
    {
      name: "Chris M.",
      stars: 3,
      text: "Food was fine, service was slow.",
      age: 24 * 240,
      location: 0,
      sent: "Sorry Chris! Use code SORRY10 for a discount next time.",
      reason: "Offers a discount. Google doesn't allow offers in replies.",
      suggestion: "Thank you for the feedback, Chris, and we're sorry the service was slow. We'd like to do better, so {call}.",
    },
  ],
  replied: [
    {
      name: "Aisha N.",
      stars: 5,
      text: "Delicious and cozy.",
      age: 30,
      location: 0,
      reply: "Thank you so much, Aisha! We're so glad you enjoyed it.",
      state: "approved",
    },
    {
      name: "Ben C.",
      stars: 5,
      text: "Friendly staff, great prices.",
      age: 120,
      location: 1,
      reply: "Thanks, Ben! We really appreciate it.",
      state: "live",
    },
  ],
};

export function sampleSetFor(industry: Industry): SampleSet {
  const groups = ruleGroupsFor(industry);
  if (groups.includes("health")) return HEALTH;
  if (groups.includes("professional")) return PROFESSIONAL;
  return FRIENDLY;
}

export const ALL_SAMPLE_SETS = { health: HEALTH, professional: PROFESSIONAL, friendly: FRIENDLY };
