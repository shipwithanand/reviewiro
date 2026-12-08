/**
 * The free check-up: find the business, then grade it against the top
 * businesses for the owner's search. Everything from Google is used for this
 * one request and thrown away (Google's Maps terms don't allow storing it).
 */

import { type CheckUpResult, type Industry, type WebsiteFacts, gradeProfile, industryForPlaceType } from "@reviewiro/core";
import { DETAILS_FIELDS, LOOKUP_FIELDS, NEIGHBOR_FIELDS, type PlacesClient, isPlaceId } from "@reviewiro/google";
import { neighborFacts, profileFacts, todayAt } from "./facts";

export interface BusinessOption {
  id: string;
  name: string;
  address: string;
  /** e.g. "Restaurant", used to suggest a search phrase. */
  typeLabel: string | null;
}

export interface CheckUpView {
  business: {
    id: string;
    name: string;
    address: string;
    phone: string | null;
    mapsUrl: string | null;
  };
  phrase: string;
  /** Names of the businesses we compared with, so the owner can see who. */
  comparedWith: string[];
  /**
   * Where the business came in Google's results for the phrase, searched
   * around its own address: 1-based, or null when it wasn't in the first
   * RANK_DEPTH results (or we couldn't search).
   */
  rank: number | null;
  /** How many results we looked through (0 when we couldn't search). */
  rankDepth: number;
  result: CheckUpResult;
  /** Starting rule pack for the reply check. */
  industry: Industry;
}

export interface CheckUpDeps {
  places: PlacesClient;
  readSite: (url: string | null, phone: string | null) => Promise<WebsiteFacts>;
  now?: Date;
}

/** How far around the business to look for the top businesses for the search. */
const NEARBY_METERS = 8000;
/** Results to look through for the rank. Same single call (billed per request), just a bigger page. */
export const RANK_DEPTH = 20;

export function cleanQuery(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length < 2 || text.length > max) return null;
  if (!/^[\p{L}\p{N}\s&'’.,#()\/-]+$/u.test(text)) return null;
  return text;
}

export async function lookupBusinesses(places: PlacesClient, query: string): Promise<BusinessOption[]> {
  const found = await places.searchText(query, { fields: LOOKUP_FIELDS, limit: 5 });
  return found.map((p) => ({
    id: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress ?? "",
    typeLabel: p.primaryTypeDisplayName?.text ?? null,
  }));
}

/** Null when the place doesn't exist (or the link was edited). */
export async function runCheckUp(deps: CheckUpDeps, placeId: string, phrase: string): Promise<CheckUpView | null> {
  if (!isPlaceId(placeId)) return null;
  const place = await deps.places.getPlace(placeId, DETAILS_FIELDS);
  if (!place) return null;

  const [nearby, website] = await Promise.all([
    place.location
      ? deps.places.searchText(phrase, {
          fields: NEIGHBOR_FIELDS,
          limit: RANK_DEPTH,
          near: { latitude: place.location.latitude, longitude: place.location.longitude, radiusMeters: NEARBY_METERS },
        })
      : Promise.resolve([]),
    deps.readSite(place.websiteUri ?? null, place.nationalPhoneNumber ?? null),
  ]);
  const neighbors = nearby.filter((p) => p.id !== place.id).slice(0, 3);
  const position = nearby.findIndex((p) => p.id === place.id);

  const result = gradeProfile({
    profile: profileFacts(place),
    neighbors: neighbors.map(neighborFacts),
    searchPhrase: phrase,
    website,
    today: todayAt(place.utcOffsetMinutes, deps.now),
  });

  return {
    business: {
      id: place.id,
      name: place.displayName?.text ?? "Your business",
      address: place.formattedAddress ?? "",
      phone: place.nationalPhoneNumber ?? null,
      mapsUrl: place.googleMapsUri ?? null,
    },
    phrase,
    comparedWith: neighbors.map((n) => n.displayName?.text ?? "").filter(Boolean),
    rank: position >= 0 ? position + 1 : null,
    rankDepth: nearby.length,
    result,
    industry: industryForPlaceType(place.primaryType),
  };
}
