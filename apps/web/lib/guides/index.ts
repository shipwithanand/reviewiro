/** The guides under /guides: plain answers to what owners search for. */
export interface Guide {
  slug: string;
  title: string;
  /** Shown in search results and on the guides page. */
  description: string;
  published: string; // ISO date
}

export const guides: Guide[] = [
  {
    slug: "hipaa-fines-for-review-replies",
    title: "Four real HIPAA fines for replying to online reviews",
    description:
      "Dental and health practices have paid $10,000 to $50,000 for what they wrote back to reviewers. What each reply said, and how to avoid the same mistake.",
    published: "2026-12-06",
  },
  {
    slug: "can-dentists-respond-to-google-reviews",
    title: "Can a dentist respond to Google reviews?",
    description:
      "Yes, and you should. Here’s what a reply can and can’t say under HIPAA, with a safe example for a happy patient and an unhappy one.",
    published: "2026-12-06",
  },
  {
    slug: "reply-to-negative-review-hipaa",
    title: "How to reply to a negative review without breaking HIPAA",
    description:
      "Five ready-to-use replies for the bad reviews practices get most: wait times, bills, staff, results and reviewers you don’t recognize.",
    published: "2026-12-06",
  },
];

export function guide(slug: string): Guide {
  const found = guides.find((g) => g.slug === slug);
  if (!found) throw new Error(`Unknown guide: ${slug}`);
  return found;
}
