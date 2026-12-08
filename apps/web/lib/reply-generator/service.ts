/**
 * The free review reply generator: pull a business's public reviews from
 * Google, then draft a reply for each one. Nothing from Google is stored
 * (Maps terms); the reviews live in the visitor's browser for this visit.
 */

import {
  type DraftModel,
  type FreeReplyOptions,
  type FreeReview,
  MAX_REVIEW_CHARS,
  MAX_REVIEWS,
  buildFreeRepliesPrompt,
  isFreeReplyLanguage,
  isFreeReplyLength,
  isFreeReplyTone,
  parseFreeReplies,
} from "@reviewiro/core";
import { type PlacesClient, REVIEW_FIELDS, isPlaceId } from "@reviewiro/google";

export interface ReviewCard {
  reviewerName: string;
  rating: number;
  text: string;
  /** "3 weeks ago", as Google words it. */
  when: string | null;
  /** The review on Google Maps, where the owner can reply. */
  mapsUrl: string | null;
}

export interface BusinessReviews {
  business: {
    id: string;
    name: string;
    type: string | null;
    address: string;
    rating: number | null;
    reviewCount: number | null;
    mapsUrl: string | null;
  };
  /** At most 5: Google's "most relevant", not always the newest. */
  reviews: ReviewCard[];
}

/** Null when the place doesn't exist. */
export async function loadReviews(places: PlacesClient, placeId: string): Promise<BusinessReviews | null> {
  if (!isPlaceId(placeId)) return null;
  const place = await places.getPlace(placeId, REVIEW_FIELDS);
  if (!place) return null;
  return {
    business: {
      id: place.id,
      name: place.displayName?.text ?? "Your business",
      type: place.primaryTypeDisplayName?.text ?? null,
      address: place.formattedAddress ?? "",
      rating: place.rating ?? null,
      reviewCount: place.userRatingCount ?? null,
      mapsUrl: place.googleMapsUri ?? null,
    },
    reviews: (place.reviews ?? []).slice(0, MAX_REVIEWS).map((r) => ({
      reviewerName: r.authorAttribution?.displayName?.trim() || "A Google user",
      rating: r.rating ?? 5,
      text: (r.originalText?.text ?? r.text?.text ?? "").trim(),
      when: r.relativePublishTimeDescription ?? null,
      mapsUrl: r.googleMapsUri ?? null,
    })),
  };
}

export interface DraftInput {
  options: FreeReplyOptions;
  reviews: FreeReview[];
}

/** Checks what the browser sent. Null when it isn't something we'd draft from. */
export function readDraftInput(raw: unknown): DraftInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const businessName = text(r.businessName, 120) || "our business";
  const businessType = text(r.businessType, 60);
  const signOff = text(r.signOff, 60);
  if (!isFreeReplyTone(r.tone) || !isFreeReplyLength(r.length) || !isFreeReplyLanguage(r.language)) return null;
  if (!Array.isArray(r.reviews) || r.reviews.length < 1 || r.reviews.length > MAX_REVIEWS) return null;

  const reviews: FreeReview[] = [];
  for (const item of r.reviews as unknown[]) {
    if (!item || typeof item !== "object") return null;
    const v = item as Record<string, unknown>;
    const rating = Number(v.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
    if (typeof v.text === "string" && v.text.length > MAX_REVIEW_CHARS * 2) return null;
    reviews.push({ rating, text: text(v.text, MAX_REVIEW_CHARS), reviewerName: text(v.reviewerName, 60) });
  }
  return { options: { businessName, businessType, signOff, tone: r.tone, length: r.length, language: r.language }, reviews };
}

/** One model call for every review. Null when the model gives nothing usable. */
export async function draftReplies(model: DraftModel, input: DraftInput): Promise<string[] | null> {
  const request = buildFreeRepliesPrompt(input.reviews, input.options);
  const first = parseFreeReplies(await model(request), input.reviews.length);
  if (first) return first;
  // One more try; the shape is the usual reason.
  return parseFreeReplies(await model(request), input.reviews.length);
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const t = value.replace(/\r\n/g, "\n").trim();
  return t ? t.slice(0, max) : null;
}
