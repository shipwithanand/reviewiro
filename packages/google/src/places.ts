/**
 * Google Places API (New): the public view of a business on Google Maps.
 *
 * Used by the free profile check-up on the website. Unlike the Business
 * Profile API, it needs only an API key with billing, no approval.
 *
 * Google's Maps terms: don't store what this returns (place IDs are the
 * exception). Callers use the result for one request and throw it away.
 */

export const PLACES_API_BASE = "https://places.googleapis.com/v1";

/** Only the fields the check-up reads. Field names follow the API. */
export interface Place {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  businessStatus?: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY";
  nationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  pureServiceAreaBusiness?: boolean;
  utcOffsetMinutes?: number;
  regularOpeningHours?: { periods?: Array<{ open?: { day?: number }; close?: { day?: number } }> };
  /** The next 7 days. specialDays lists dates with holiday or other special hours. */
  currentOpeningHours?: { specialDays?: Array<{ date?: { year: number; month: number; day: number } }> };
  rating?: number;
  userRatingCount?: number;
  /** At most 5, "most relevant" first, not newest. */
  reviews?: PlaceReview[];
  /** At most 10. */
  photos?: Array<{ name: string }>;
}

/** One public review. `text` may be translated; `originalText` is as written. */
export interface PlaceReview {
  publishTime?: string;
  relativePublishTimeDescription?: string;
  rating?: number;
  text?: { text: string; languageCode?: string };
  originalText?: { text: string; languageCode?: string };
  authorAttribution?: { displayName?: string };
  googleMapsUri?: string;
}

/** Search results while the owner looks for their business (Text Search Pro). */
export const LOOKUP_FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.primaryTypeDisplayName",
];

/** The business itself (Place Details Enterprise + Atmosphere, because of reviews). */
export const DETAILS_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "primaryType",
  "primaryTypeDisplayName",
  "businessStatus",
  "nationalPhoneNumber",
  "websiteUri",
  "googleMapsUri",
  "pureServiceAreaBusiness",
  "utcOffsetMinutes",
  "regularOpeningHours",
  "currentOpeningHours",
  "rating",
  "userRatingCount",
  "reviews",
  "photos",
];

/**
 * For the free reply generator: the business's reviews. Billed as Place
 * Details Enterprise + Atmosphere, the same as a check-up's details call, so
 * the two share one monthly allowance (see apps/web/lib/check-up/usage.ts).
 */
export const REVIEW_FIELDS = ["id", "displayName", "primaryTypeDisplayName", "formattedAddress", "googleMapsUri", "rating", "userRatingCount", "reviews"];

/** The businesses that show up for the owner's search (Text Search Enterprise). */
export const NEIGHBOR_FIELDS = [
  "places.id",
  "places.displayName",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.rating",
  "places.userRatingCount",
  "places.currentOpeningHours",
  "places.photos",
];

export interface PlacesClient {
  /** Up to `limit` places for a free-text query, optionally near a point. */
  searchText(query: string, options: SearchOptions): Promise<Place[]>;
  getPlace(placeId: string, fields: string[]): Promise<Place | null>;
}

export interface SearchOptions {
  fields: string[];
  limit: number;
  near?: { latitude: number; longitude: number; radiusMeters: number };
}

export class PlacesError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "PlacesError";
  }
}

/** Google's place IDs: letters, digits, "-" and "_". Checked before one goes in a URL. */
export function isPlaceId(value: string): boolean {
  return /^[A-Za-z0-9_-]{10,300}$/.test(value);
}

export function createPlacesClient(apiKey: string, fetchImpl: typeof fetch = fetch): PlacesClient {
  const headers = (fields: string[]) => ({
    "Content-Type": "application/json",
    "X-Goog-Api-Key": apiKey,
    "X-Goog-FieldMask": fields.join(","),
  });

  async function read(response: Response): Promise<unknown> {
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new PlacesError(`Places API ${response.status}: ${body.slice(0, 300)}`, response.status);
    }
    return response.json();
  }

  return {
    async searchText(query, options) {
      const body: Record<string, unknown> = {
        textQuery: query,
        pageSize: options.limit,
        languageCode: "en",
        regionCode: "us",
      };
      if (options.near) {
        body.locationBias = {
          circle: {
            center: { latitude: options.near.latitude, longitude: options.near.longitude },
            radius: options.near.radiusMeters,
          },
        };
      }
      const response = await fetchImpl(`${PLACES_API_BASE}/places:searchText`, {
        method: "POST",
        headers: headers(options.fields),
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await read(response)) as { places?: Place[] };
      return (data.places ?? []).slice(0, options.limit);
    },

    async getPlace(placeId, fields) {
      if (!isPlaceId(placeId)) return null;
      const response = await fetchImpl(`${PLACES_API_BASE}/places/${placeId}?languageCode=en&regionCode=us`, {
        headers: headers(fields),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 404 || response.status === 400) return null;
      return (await read(response)) as Place;
    },
  };
}
