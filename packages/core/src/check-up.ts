/**
 * The free Google profile check-up on the website.
 *
 * gradeProfile() turns what we can see of a business on Google, plus the top
 * businesses for the owner's search, into a short list of checks. Each check
 * is "fix" (fix first), "worth" (worth fixing), "good" (looks good) or is
 * left out when we can't tell. The percent score only counts the checks we
 * could actually see, weighted by how much each one matters.
 *
 * Pure: no network, no clock (pass `today`). Thresholds come from consumer
 * surveys (BrightLocal 2026: 47% skip businesses under 20 reviews, 68% want
 * 4+ stars, 74% only read reviews from the last 3 months).
 */

import type { Industry } from "./industries";

export type Grade = "fix" | "worth" | "good";

export type CheckId =
  | "category"
  | "hours"
  | "review-count"
  | "rating"
  | "recent-reviews"
  | "contact"
  | "photos"
  | "website"
  | "name"
  | "address";

export interface ProfileFacts {
  name: string;
  /** The address Google shows, if any. */
  address?: string | null;
  /** True when the business hides its address and serves an area instead. */
  serviceArea?: boolean;
  /** Google's place type, e.g. "restaurant", and its label, e.g. "Restaurant". */
  primaryType?: string | null;
  primaryTypeLabel?: string | null;
  status?: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY" | null;
  phone?: string | null;
  website?: string | null;
  /** How many days a week have opening hours. Null when no hours are set. */
  openDays: number | null;
  /** Dates (YYYY-MM-DD) in the next 7 days that have special hours. */
  specialHourDates: string[];
  rating?: number | null;
  reviewCount?: number | null;
  /** Publish dates of the reviews Google shows us (at most 5, not the newest). */
  reviewDates: string[];
  /** Photos Google shows us. It returns at most 10. */
  photoCount: number;
}

export interface NeighborFacts {
  name: string;
  primaryType?: string | null;
  primaryTypeLabel?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  specialHourDates: string[];
  photoCount: number;
}

/** What we found on the business's own website. "none" when it has no website. */
export type WebsiteFacts = "match" | "mismatch" | "unreadable" | "none";

export interface CheckUpInput {
  profile: ProfileFacts;
  /** The top businesses for the owner's search, not including them. Up to 3 are used. */
  neighbors: NeighborFacts[];
  /** What the owner said customers search for, e.g. "brunch". */
  searchPhrase: string;
  website: WebsiteFacts;
  /** Today's date in the business's time zone, YYYY-MM-DD. */
  today: string;
}

export interface Check {
  id: CheckId;
  grade: Grade;
  /** Ranking checks affect how often you show up; conversion checks affect whether people choose you. */
  kind: "ranking" | "conversion";
  /** One line: what we saw. */
  title: string;
  /** Why it matters, in plain words. */
  why: string;
  /** What to do, when there's something to do. */
  how?: string;
  /** Anything uncertain about what we could see. */
  caveat?: string;
  /** Score points this check would add if fixed (0 when it looks good). */
  gain: number;
}

export interface Comparison {
  /** How many neighbors were compared (0 to 3). */
  count: number;
  you: { reviewCount: number | null; rating: number | null; holidayHours: boolean | null; photos: string };
  /** Averages over neighbors that have a value. */
  neighbors: { reviewCount: number | null; rating: number | null; holidayHours: string | null; photos: string | null };
  /** One plain-English line, e.g. "Your rating matches, but they have 2.5 times more reviews." */
  summary: string;
}

/** A check before its points are worked out. */
type Draft = Omit<Check, "gain">;

export interface CheckUpResult {
  /** 0 to 100, from the checks we could see (see scoreChecks). */
  score: number;
  /** What the score means in plain words: "Strong", "Good, with room to grow"... */
  level: string;
  /** The big headline: what to do. */
  headline: string;
  counts: Record<Grade, number>;
  /** Fix first, then worth fixing, then looks good; ranking before conversion within each. */
  checks: Check[];
  comparison: Comparison;
}

/** Below this many reviews, about half of people look elsewhere. */
export const MIN_REVIEWS = 20;
/** Most people want at least this rating. */
export const MIN_RATING = 4.0;
/** Reviews older than this mostly go unread. */
export const RECENT_DAYS = 90;
/** Google returns at most 10 photos, so 10 means "10 or more". */
export const PHOTO_CAP = 10;

/** Google place types too broad to help anyone find you. */
const GENERIC_TYPES = new Set([
  "establishment",
  "point_of_interest",
  "store",
  "service",
  "food",
  "health",
  "finance",
  "general_contractor",
  "local_business",
  "corporate_office",
]);

export function gradeProfile(input: CheckUpInput): CheckUpResult {
  const neighbors = input.neighbors.slice(0, 3);
  const checks = [
    categoryCheck(input.profile, neighbors, input.searchPhrase),
    hoursCheck(input.profile, input.today),
    reviewCountCheck(input.profile, neighbors, input.searchPhrase),
    ratingCheck(input.profile, neighbors),
    recentReviewsCheck(input.profile, input.today),
    contactCheck(input.profile),
    photosCheck(input.profile),
    websiteCheck(input.website),
    nameCheck(input.profile),
    addressCheck(input.profile),
  ]
    .filter((check): check is Omit<Check, "gain"> => check !== null)
    .map((check, _i, all) => ({ ...check, gain: pointsIfFixed(check, all) }));

  const order: Record<Grade, number> = { fix: 0, worth: 1, good: 2 };
  checks.sort((a, b) => order[a.grade] - order[b.grade] || (a.kind === b.kind ? 0 : a.kind === "ranking" ? -1 : 1));

  const counts: Record<Grade, number> = { fix: 0, worth: 0, good: 0 };
  for (const check of checks) counts[check.grade] += 1;

  const score = scoreChecks(checks);
  return { score, level: scoreLevel(score), headline: summarize(counts).headline, counts, checks, comparison: compare(input.profile, neighbors, input.today) };
}

/** How much each check counts toward the score. Ranking checks weigh most. */
export const CHECK_WEIGHTS: Record<CheckId, number> = {
  category: 20,
  hours: 15,
  "review-count": 15,
  rating: 15,
  "recent-reviews": 10,
  contact: 10,
  photos: 10,
  website: 5,
  address: 10,
  name: 5,
};

const GRADE_POINTS: Record<Grade, number> = { good: 1, worth: 0.5, fix: 0 };

/**
 * Percent of the possible points, over the checks we could see. A check we
 * couldn't run (no website, no reviews yet) is left out, not counted as zero.
 */
export function scoreChecks(checks: Pick<Check, "id" | "grade">[]): number {
  const possible = checks.reduce((sum, c) => sum + CHECK_WEIGHTS[c.id], 0);
  if (possible === 0) return 0;
  const earned = checks.reduce((sum, c) => sum + CHECK_WEIGHTS[c.id] * GRADE_POINTS[c.grade], 0);
  return Math.round((earned / possible) * 100);
}

/**
 * How many score points fixing this check would add, with everything else as
 * it is. Rounded, so the gains may not add up exactly to 100 minus the score.
 */
export function pointsIfFixed(check: Pick<Check, "id" | "grade">, all: Pick<Check, "id" | "grade">[]): number {
  const possible = all.reduce((sum, c) => sum + CHECK_WEIGHTS[c.id], 0);
  if (possible === 0) return 0;
  return Math.round(((CHECK_WEIGHTS[check.id] * (1 - GRADE_POINTS[check.grade])) / possible) * 100);
}

/** One plain line for a score. */
export function scoreLevel(score: number): string {
  if (score >= 85) return "Strong profile";
  if (score >= 65) return "Good, with room to grow";
  if (score >= 40) return "Needs some work";
  return "Needs attention";
}

/** The label and headline for a set of counts. Also used when the reply check adds a fix. */
export function summarize(counts: Record<Grade, number>): { level: string; headline: string } {
  const level =
    counts.fix >= 3 ? "Needs attention" : counts.fix > 0 ? "Good foundation" : counts.worth > 1 ? "Looking good" : "In great shape";
  const headline =
    counts.fix > 0
      ? `${plural(counts.fix, "thing")} to fix first.`
      : counts.worth > 0
        ? `Nothing urgent. ${plural(counts.worth, "thing")} worth fixing.`
        : "Everything we can see looks good.";
  return { level, headline };
}

// ---------------------------------------------------------------- checks

function categoryCheck(profile: ProfileFacts, neighbors: NeighborFacts[], phrase: string): Draft {
  const label = profile.primaryTypeLabel?.trim();
  const base = { id: "category" as const, kind: "ranking" as const };
  const extraTip = "We can't see your extra categories from outside. Check they're specific too.";

  if (!profile.primaryType || !label || GENERIC_TYPES.has(profile.primaryType)) {
    return {
      ...base,
      grade: "fix",
      title: label ? `Google lists you only as "${label}"` : "Google doesn't show a clear category for you",
      why: "Your main category is the biggest thing Google uses to decide which searches you show up for.",
      how: "In your Google profile, go to Edit profile, then Business category, and pick the most specific one that fits.",
    };
  }

  const theirs = neighbors.filter((n) => n.primaryType && n.primaryTypeLabel);
  const shared = theirs.filter((n) => n.primaryType === profile.primaryType).length;
  if (theirs.length >= 2 && shared === 0) {
    const common = mostCommon(theirs.map((n) => n.primaryTypeLabel!));
    return {
      ...base,
      grade: "worth",
      title: `You're listed as "${label}"; the top 3 for "${phrase}" are mostly "${common}"`,
      why: "Google matches searches to categories. If yours is different from the businesses that show up, you may be missing searches you want.",
      how: `If "${common}" really describes you, add it, as your main category or as an extra one. Only pick categories that are true.`,
      caveat: extraTip,
    };
  }

  return {
    ...base,
    grade: "good",
    title: `Google lists you as "${label}"`,
    why: "A specific main category helps you show up for the right searches.",
    caveat: extraTip,
  };
}

function hoursCheck(profile: ProfileFacts, today: string): Draft {
  const base = { id: "hours" as const, kind: "ranking" as const };
  if (profile.openDays === null) {
    return {
      ...base,
      grade: "fix",
      title: "Your opening hours aren't set",
      why: "Google favors businesses that are open when people search, and most people check hours before they come.",
      how: "In your Google profile, go to Edit profile, then Hours, and add your hours for each day.",
    };
  }
  const missing = holidaysWithin(today, 7).filter((h) => !profile.specialHourDates.includes(h.date));
  if (missing.length > 0) {
    const names = joinWords(missing.map((h) => h.name));
    return {
      ...base,
      grade: "fix",
      title: `Your ${names} hours aren't set`,
      why: `People searching that day see "Hours might differ", and Google can show you less when it isn't sure you're open.`,
      how: "In your Google profile, go to Edit profile, then Hours, then Holiday hours. It takes about 2 minutes.",
    };
  }
  const next = nextHoliday(today);
  return {
    ...base,
    grade: "good",
    title: "Your opening hours are set",
    why: "Google favors businesses that are open when people search.",
    caveat: next ? `Next holiday: ${next.name}. Set your hours for it a week or two ahead.` : undefined,
  };
}

function reviewCountCheck(profile: ProfileFacts, neighbors: NeighborFacts[], phrase: string): Draft {
  const count = profile.reviewCount ?? 0;
  const avg = average(neighbors.map((n) => n.reviewCount));
  const base = { id: "review-count" as const, kind: "ranking" as const };
  const how = "Ask every customer after their visit, with a direct link to your Google review box. Don't offer rewards: Google doesn't allow it.";
  const why = "More reviews help you show up and get chosen. About half of people skip businesses with fewer than 20.";

  if (count === 0) {
    return { ...base, grade: "fix", title: "You don't have any Google reviews yet", why, how };
  }
  const versus = avg !== null ? `; the top ${neighbors.filter((n) => n.reviewCount != null).length} for "${phrase}" average ${Math.round(avg).toLocaleString("en-US")}` : "";
  const title = `${plural(count, "review")}${versus}`;
  if (count < MIN_REVIEWS || (avg !== null && count < avg / 3)) return { ...base, grade: "fix", title, why, how };
  if (avg !== null && count < avg * 0.9) return { ...base, grade: "worth", title, why, how };
  return { ...base, grade: "good", title, why: "You have as many reviews as the businesses you're up against, or more. Keep them coming." };
}

function ratingCheck(profile: ProfileFacts, neighbors: NeighborFacts[]): Draft | null {
  if (profile.rating == null || !profile.reviewCount) return null;
  const rating = profile.rating;
  const avg = average(neighbors.map((n) => n.rating));
  const base = { id: "rating" as const, kind: "ranking" as const };
  const how = "Reply calmly to unhappy reviews and keep asking every customer for one. New reviews lift your average over time.";

  if (rating < MIN_RATING) {
    return {
      ...base,
      grade: "fix",
      title: `${stars(rating)} stars, under the 4.0 most people look for`,
      why: "About 2 in 3 people only consider businesses with 4 stars or more.",
      how,
    };
  }
  if (avg !== null && rating < avg - 0.15) {
    return {
      ...base,
      grade: "worth",
      title: `${stars(rating)} stars; the top businesses near you average ${stars(avg)}`,
      why: "Rating is one of the things Google and customers weigh most.",
      how,
    };
  }
  return { ...base, grade: "good", title: `${stars(rating)} stars, above the 4.0 most people look for`, why: "Rating is one of the things Google and customers weigh most." };
}

function recentReviewsCheck(profile: ProfileFacts, today: string): Draft | null {
  if (!profile.reviewCount) return null;
  const base = { id: "recent-reviews" as const, kind: "ranking" as const };
  const caveat = "Google only shows us 5 of your reviews, and not always the newest.";
  const recent = profile.reviewDates.some((d) => daysBetween(d.slice(0, 10), today) <= RECENT_DAYS);
  if (recent) {
    return { ...base, grade: "good", title: "You have reviews from the last 3 months", why: "3 in 4 people only read recent reviews." };
  }
  return {
    ...base,
    grade: "worth",
    title: "We couldn't see a review from the last 3 months",
    why: "3 in 4 people only read reviews from the last 3 months, and a steady flow also helps you show up.",
    how: "Ask for reviews every week rather than all at once.",
    caveat: `${caveat} If you've had recent ones, you can skip this.`,
  };
}

function contactCheck(profile: ProfileFacts): Draft {
  const base = { id: "contact" as const, kind: "conversion" as const };
  if (profile.status === "CLOSED_TEMPORARILY" || profile.status === "CLOSED_PERMANENTLY") {
    return {
      ...base,
      grade: "fix",
      title: `Google shows you as ${profile.status === "CLOSED_PERMANENTLY" ? "permanently" : "temporarily"} closed`,
      why: "Closed businesses drop out of most searches.",
      how: "If you're open, go to Edit profile, then Opening date and status, and mark yourself open.",
    };
  }
  if (!profile.phone) {
    return {
      ...base,
      grade: "fix",
      title: "There's no phone number on your profile",
      why: "Calling straight from Google is one of the most common ways people get in touch.",
      how: "In your Google profile, go to Edit profile, then Contact, and add your main number.",
    };
  }
  if (!profile.website) {
    return {
      ...base,
      grade: "worth",
      title: "There's no website on your profile",
      why: "Many people check a website before they visit, and it helps Google understand what you do.",
      how: "Add your website under Edit profile, then Contact. A simple one-page site is enough.",
    };
  }
  return { ...base, grade: "good", title: "Phone, website and open status are set", why: "People can reach you straight from Google." };
}

function photosCheck(profile: ProfileFacts): Draft {
  const base = { id: "photos" as const, kind: "conversion" as const };
  const why = "Google says profiles with photos get 42% more requests for directions and 35% more website clicks.";
  if (profile.photoCount >= PHOTO_CAP) return { ...base, grade: "good", title: "10 or more photos", why };
  return {
    ...base,
    grade: profile.photoCount === 0 ? "fix" : "worth",
    title: profile.photoCount === 0 ? "We couldn't see any photos" : `We can see ${plural(profile.photoCount, "photo")}`,
    why,
    how: "Add a few real photos every month: outside (so people find you), inside, your team and your work.",
  };
}

function websiteCheck(website: WebsiteFacts): Draft | null {
  const base = { id: "website" as const, kind: "conversion" as const };
  if (website === "none" || website === "unreadable") return null;
  if (website === "match") {
    return { ...base, grade: "good", title: "Your website shows the same phone number", why: "Matching details help Google trust that your profile is right." };
  }
  return {
    ...base,
    grade: "worth",
    title: "Your website doesn't show the same phone number",
    why: "When your website and Google profile disagree, Google is less sure which is right, and customers may call the wrong number.",
    how: "Put the number from your Google profile on every page of your website, usually in the header or footer.",
    caveat: "We only read your home page.",
  };
}

// ---------------------------------------------------------------- comparison

function compare(profile: ProfileFacts, neighbors: NeighborFacts[], today: string): Comparison {
  const holidays = holidaysWithin(today, 7).map((h) => h.date);
  const hasHoliday = (dates: string[]) => holidays.length === 0 ? null : holidays.every((d) => dates.includes(d));
  const photos = (n: number) => (n >= PHOTO_CAP ? "10+" : String(n));
  const avgCount = average(neighbors.map((n) => n.reviewCount));
  const avgRating = average(neighbors.map((n) => n.rating));
  const withHoliday = holidays.length ? neighbors.filter((n) => hasHoliday(n.specialHourDates)).length : null;
  const avgPhotos = neighbors.length ? average(neighbors.map((n) => n.photoCount)) : null;

  return {
    count: neighbors.length,
    you: {
      reviewCount: profile.reviewCount ?? 0,
      rating: profile.rating ?? null,
      holidayHours: hasHoliday(profile.specialHourDates),
      photos: photos(profile.photoCount),
    },
    neighbors: {
      reviewCount: avgCount === null ? null : Math.round(avgCount),
      rating: avgRating === null ? null : Math.round(avgRating * 10) / 10,
      holidayHours: withHoliday === null ? null : `${withHoliday} of ${neighbors.length}`,
      photos: avgPhotos === null ? null : avgPhotos >= PHOTO_CAP ? "10+" : String(Math.round(avgPhotos)),
    },
    summary: comparisonLine(profile, avgCount, avgRating, neighbors.length),
  };
}

function comparisonLine(profile: ProfileFacts, avgCount: number | null, avgRating: number | null, n: number): string {
  if (n === 0) return "We couldn't find other businesses for this search to compare with.";
  const count = profile.reviewCount ?? 0;
  const rating = profile.rating ?? null;

  // Each part has a direction: -1 behind, 0 level, 1 ahead.
  const parts: Array<{ text: string; dir: number }> = [];
  if (avgRating !== null && rating !== null) {
    if (rating < avgRating - 0.15) parts.push({ text: "your rating is lower", dir: -1 });
    else if (rating > avgRating + 0.15) parts.push({ text: "your rating is higher", dir: 1 });
    else parts.push({ text: "your rating is about the same", dir: 0 });
  }
  if (avgCount !== null) {
    if (count === 0) parts.push({ text: "they have reviews and you don't yet", dir: -1 });
    else if (count < avgCount * 0.9) {
      const times = avgCount / count;
      parts.push({
        text: times >= 1.5 ? `they have ${times >= 10 ? "over 10" : formatTimes(times)} times more reviews` : "they have a few more reviews",
        dir: -1,
      });
    } else if (count > avgCount * 1.1) parts.push({ text: "you have more reviews", dir: 1 });
    else parts.push({ text: "you have about as many reviews", dir: 0 });
  }
  if (parts.length === 0) return "We couldn't compare reviews for this search.";

  const [first, second] = parts as [{ text: string; dir: number }, { text: string; dir: number } | undefined];
  const mixed = second !== undefined && (first.dir < 0) !== (second.dir < 0);
  const line = capitalize(second ? `${first.text}${mixed ? ", but " : ", and "}${second.text}` : first.text);
  const ahead = parts.every((p) => p.dir >= 0) && parts.some((p) => p.dir > 0);
  return ahead ? `${line}. You're ahead of the top businesses for this search.` : `${line}.`;
}

// ---------------------------------------------------------------- holidays

export interface Holiday {
  name: string;
  date: string;
}

/** US holidays that commonly change opening hours, for one year. */
export function holidaysFor(year: number): Holiday[] {
  const d = (month: number, day: number) => isoDate(year, month, day);
  return [
    { name: "New Year's Day", date: d(1, 1) },
    { name: "Memorial Day", date: nthWeekday(year, 5, 1, -1) },
    { name: "Independence Day", date: d(7, 4) },
    { name: "Labor Day", date: nthWeekday(year, 9, 1, 1) },
    { name: "Thanksgiving", date: nthWeekday(year, 11, 4, 4) },
    { name: "Christmas Eve", date: d(12, 24) },
    { name: "Christmas Day", date: d(12, 25) },
    { name: "New Year's Eve", date: d(12, 31) },
  ];
}

/** Holidays from today through the next `days` days (Google shows special hours a week ahead). */
export function holidaysWithin(today: string, days: number): Holiday[] {
  const year = Number(today.slice(0, 4));
  return [...holidaysFor(year), ...holidaysFor(year + 1)].filter((h) => {
    const gap = daysBetween(today, h.date);
    return gap >= 0 && gap < days;
  });
}

function nextHoliday(today: string): Holiday | null {
  const year = Number(today.slice(0, 4));
  return [...holidaysFor(year), ...holidaysFor(year + 1)].find((h) => daysBetween(today, h.date) >= 0) ?? null;
}

/** The nth weekday (0 = Sunday) of a month; n = -1 for the last one. */
function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  if (n > 0) {
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
    return isoDate(year, month, day);
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const last = new Date(Date.UTC(year, month - 1, lastDay)).getUTCDay();
  return isoDate(year, month, lastDay - ((last - weekday + 7) % 7));
}

// ---------------------------------------------------------------- helpers

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function average(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
}

function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0];
}

function plural(n: number, word: string): string {
  return `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
}

function stars(value: number): string {
  return value.toFixed(1);
}

function formatTimes(value: number): string {
  const half = Math.round(value * 2) / 2;
  return Number.isInteger(half) ? String(half) : half.toFixed(1);
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------- reply check

/**
 * Picks the rule pack for the reply check from Google's place type. The owner
 * can change it; this is only the starting guess.
 */
export function industryForPlaceType(type: string | null | undefined): Industry {
  const t = (type ?? "").toLowerCase();
  if (!t) return "other";
  if (t === "dentist" || t.startsWith("dental")) return "dental";
  if (t.includes("veterinar")) return "vet";
  if (t === "lawyer" || t.includes("attorney") || t.includes("law_firm")) return "law";
  if (t.includes("accounting") || t.includes("accountant") || t.includes("tax_")) return "accounting";
  if (
    ["doctor", "hospital", "physiotherapist", "chiropractor", "pharmacy", "drugstore", "medical_lab", "skin_care_clinic"].includes(t) ||
    t.startsWith("medical")
  ) {
    return "medical";
  }
  if (
    t.endsWith("restaurant") ||
    ["cafe", "coffee_shop", "bakery", "bar", "pub", "meal_takeaway", "meal_delivery", "ice_cream_shop", "food_court", "diner", "brunch_restaurant", "sandwich_shop", "pizza_restaurant", "deli", "tea_house", "juice_shop", "wine_bar", "night_club"].includes(t)
  ) {
    return "restaurant";
  }
  if (t.endsWith("_store") || t === "store" || t.includes("shop") || t === "florist" || t === "market" || t === "supermarket") return "retail";
  if (
    ["plumber", "electrician", "roofing_contractor", "locksmith", "painter", "moving_company", "general_contractor", "hvac_contractor", "landscaper", "pest_control_service", "cleaning_service", "handyman", "carpenter"].includes(t) ||
    t.endsWith("_contractor")
  ) {
    return "home_services";
  }
  return "other";
}

/** Words that only belong in ads, not in a business name. */
const PROMO_WORDS = /\b(best|#1|no\.? ?1|cheap|cheapest|top rated|near me|open 24|24\/7|discount|sale)\b/i;

function nameCheck(profile: ProfileFacts): Draft | null {
  const name = profile.name.trim();
  if (!name || name === "Your business") return null;
  const base = { id: "name" as const, kind: "ranking" as const };
  const promo = name.match(PROMO_WORDS);
  if (promo || /\d{3}[-. )]\d{3}[-. ]\d{4}|https?:|www\./i.test(name)) {
    return {
      ...base,
      grade: "fix",
      title: `Your Google name includes “${promo ? promo[0] : "a phone number or link"}”`,
      why: "Google asks that the name match your sign. Ad words, phone numbers and links in the name can get a profile suspended.",
      how: "In your Google profile, go to Edit profile, then Business name, and use the name on your sign.",
    };
  }
  const extra = name.match(/\s[|–—-]\s(.+)$/) ?? name.match(/\s\|\s*(.+)$/);
  const shouting = name.replace(/[^A-Za-z]/g, "").length > 4 && name === name.toUpperCase();
  if (extra || name.length > 50 || shouting) {
    const what = extra ? `“${extra[1]!.trim()}”` : shouting ? "all capital letters" : "a lot of extra words";
    return {
      ...base,
      grade: "worth",
      title: `Your Google name has ${extra ? `extra words: ${what}` : what}`,
      why: "Google asks that the name match your sign. Extra words like the city or your services can get a profile flagged.",
      how: "If that's exactly what's on your sign, you're fine. If not, change it under Edit profile, then Business name.",
    };
  }
  return { ...base, grade: "good", title: "Your name looks like the name on your sign", why: "A clean, real name keeps your profile safe from suspension." };
}

function addressCheck(profile: ProfileFacts): Draft | null {
  const base = { id: "address" as const, kind: "ranking" as const };
  if (profile.serviceArea) {
    return {
      ...base,
      grade: "good",
      title: "You serve customers in an area, with your address hidden",
      why: "That's right for businesses that go to their customers. Google uses your service area instead.",
    };
  }
  const address = profile.address?.trim();
  if (!address) {
    return {
      ...base,
      grade: "fix",
      title: "Google doesn't show an address for you",
      why: "Without an address or service area, Google can't tell where you are, so you show up in fewer nearby searches.",
      how: "In your Google profile, go to Edit profile, then Location, and add your address. If you go to customers, set a service area instead.",
    };
  }
  if (!/\d/.test(address.split(",")[0] ?? "")) {
    return {
      ...base,
      grade: "worth",
      title: "Google shows only part of your address",
      why: `We see “${address}”. A full street address helps Google and customers find you.`,
      how: "Add the street and number under Edit profile, then Location.",
    };
  }
  return { ...base, grade: "good", title: "Your full address shows on Google", why: "Your address shown in the right town is one of the strongest signals for nearby searches." };
}
