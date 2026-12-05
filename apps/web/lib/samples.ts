/** Sample reviews and replies for the demos. Every reply must pass checkReply(); see samples.test.ts. */

import type { Industry } from "@reviewiro/core";

export type ReviewPart = string | { private: string };

export interface DemoReview {
  business: string;
  name: string;
  stars: number;
  text: ReviewPart[];
  reply: string;
  safeTag: string;
  leftOut: string;
  pack: "strict" | "friendly";
  industry: Industry;
}

export const safeDentalReply =
  "Thank you for the kind words! Our team works hard to make everyone feel calm and comfortable, and reading this made our day.";

export const demoReviews: DemoReview[] = [
  {
    business: "Maple Grove Dental",
    name: "Sarah M.",
    stars: 5,
    text: ["Dr. Patel was so gentle with my ", { private: "crown replacement" }, ". Highly recommend!"],
    reply: safeDentalReply,
    safeTag: "Privacy-safe",
    leftOut: "Left out: treatment",
    pack: "strict",
    industry: "dental",
  },
  {
    business: "Maple Grove Dental",
    name: "Mark T.",
    stars: 2,
    text: ["Long wait for my ", { private: "root canal" }, ", then a ", { private: "bill" }, " I didn’t expect."],
    reply:
      "Thank you for telling us. We take feedback like this seriously. Please call our office and ask for the manager, so we can talk privately.",
    safeTag: "Privacy-safe",
    leftOut: "Left out: treatment, bill",
    pack: "strict",
    industry: "dental",
  },
  {
    business: "Corner Table Cafe",
    name: "Priya K.",
    stars: 5,
    text: ["Best pancakes in town, and the staff are always so cheerful!"],
    reply:
      "Pancakes and good company, that’s our kind of morning! Thank you for coming in. The whole kitchen is smiling.",
    safeTag: "Good to go",
    leftOut: "Friendly rules",
    pack: "friendly",
    industry: "restaurant",
  },
];

export type ShopKind = "dental" | "vet" | "law" | "cafe" | "shop" | "salon";

export interface ShopSample {
  kind: ShopKind;
  label: string;
  pack: "strict" | "friendly";
  industry: Industry;
  review: string;
  reply: string;
  leftOut: string;
}

export const shops: ShopSample[] = [
  {
    kind: "dental",
    label: "Dental",
    pack: "strict",
    industry: "dental",
    review: "My new veneers look amazing!",
    reply: "What a lovely message, thank you! We’re proud of our team and so happy to read this.",
    leftOut: "the veneers",
  },
  {
    kind: "vet",
    label: "Vet",
    pack: "strict",
    industry: "vet",
    review: "They took such good care of Biscuit after his surgery.",
    reply: "Thank you for these kind words. Our whole team loves animals, and this means a lot to us.",
    leftOut: "the surgery",
  },
  {
    kind: "law",
    label: "Law",
    pack: "strict",
    industry: "law",
    review: "Got me a great settlement after my accident.",
    reply: "Thank you for taking the time to write this. Our team works hard every day, and we appreciate it.",
    leftOut: "the case and the settlement",
  },
  {
    kind: "cafe",
    label: "Restaurant",
    pack: "friendly",
    industry: "restaurant",
    review: "Cozy spot, but my soup was cold.",
    reply: "Thanks for the honest note, and sorry about the soup! We hope you’ll give us another try.",
    leftOut: "a free meal for a better review",
  },
  {
    kind: "shop",
    label: "Retail",
    pack: "friendly",
    industry: "retail",
    review: "Found the perfect birthday gift here.",
    reply: "That makes us so happy! Thank you for shopping with us, and happy birthday to the lucky person.",
    leftOut: "a coupon link",
  },
  {
    kind: "salon",
    label: "Salon",
    pack: "friendly",
    industry: "home_services",
    review: "Love my new haircut!",
    reply: "We love hearing that! Thank you for stopping by, and enjoy the new look.",
    leftOut: "a promo for next time",
  },
];
