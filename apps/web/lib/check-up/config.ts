import "server-only";
import { type PlacesClient, createPlacesClient } from "@reviewiro/google";
import { fakePlacesClient } from "./fake-places";

/**
 * The Places client, or null when the check-up isn't switched on yet.
 * GOOGLE_PLACES_API_KEY is a server-only key (never NEXT_PUBLIC). In
 * development, CHECK_UP_FAKE_PLACES=1 uses sample data instead.
 */
export function placesFromEnv(): PlacesClient | null {
  if (process.env.CHECK_UP_FAKE_PLACES === "1" && process.env.NODE_ENV !== "production") return fakePlacesClient;
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  return key ? createPlacesClient(key) : null;
}

/** Overrides the site-wide daily cap, e.g. CHECK_UP_DAILY_LIMIT=50. */
export function dailyLimitFromEnv(): number | undefined {
  const n = Number(process.env.CHECK_UP_DAILY_LIMIT);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
