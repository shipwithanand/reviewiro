/**
 * Site-wide facts used on the marketing pages.
 * Fill in the legal details before the site goes live; they appear in the
 * privacy policy, terms and contact page.
 */
export const site = {
  name: "Reviewiro",
  url: "https://reviewiro.com",
  tagline: "Reply warmly. Reveal nothing.",
  description:
    "Reviewiro drafts warm, privacy-safe replies to your Google reviews and lets you approve each one with one tap from email.",
  emails: {
    hello: "hello@reviewiro.com",
    support: "support@reviewiro.com",
    privacy: "privacy@reviewiro.com",
  },
  // TODO(Anand): confirm before launch.
  legal: {
    entityName: "Reviewiro",
    mailingAddress: "Mailing address coming soon",
    governingState: "Illinois",
    effectiveDate: "December 5, 2026",
  },
} as const;

/**
 * Where every sign-up button goes: the waitlist form. Reviewiro is in early
 * access, so no public page links to /sign-up; the header's Sign in is for
 * people who already have an account.
 */
export const earlyAccessHref = "/early-access";

/** The two prices most visitors need, shown on the home page and pricing page. */
export const priceSummary = "Plans from $19 a month. $59 per location for dental, medical, vet, law and accounting.";

export interface Plan {
  name: string;
  forWho: string;
  price: string;
  unit: string;
  features: string[];
  highlight?: boolean;
}

/** Pricing from the project context, section 4. */
export const plans: Plan[] = [
  {
    name: "Free",
    forWho: "Trying it out",
    price: "$0",
    unit: "1 location",
    features: ["10 replies a month", "Friendly rules", "One-tap email approval"],
  },
  {
    name: "Friendly",
    forWho: "Restaurants, retail and services",
    price: "$19",
    unit: "per location a month",
    features: [
      "Unlimited replies",
      "Friendly rules: no promos, links or incentives",
      "Your tone and sign-off",
      "Team roles",
    ],
  },
  {
    name: "Protected",
    forWho: "Dental, medical, vet, law and accounting",
    price: "$59",
    unit: "per location a month",
    features: [
      "Everything in Friendly",
      "Strict rules that keep patient and client details out",
      "Staff edits checked before posting",
      "A check of your past replies",
    ],
    highlight: true,
  },
  {
    name: "Group",
    forWho: "5+ locations, groups and agencies",
    price: "$45",
    unit: "per location a month, billed yearly",
    features: ["Everything in Protected", "Location switcher", "Priority support"],
  },
];
