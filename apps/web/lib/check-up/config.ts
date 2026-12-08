import "server-only";
import { type PlacesClient, createPlacesClient } from "@reviewiro/google";
import { fakePlacesClient } from "./fake-places";
import { LIMITS, type SiteLimits, type UsageKind } from "./usage";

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

/**
 * Site-wide caps for check-ups, from CHECK_UP_DAILY_LIMIT and
 * CHECK_UP_MONTHLY_LIMIT (defaults in LIMITS keep Google at $0).
 * Lookups get 5 times the room, never more than 4,500 a month.
 */
export function siteLimitsFromEnv(): Record<UsageKind, SiteLimits> {
  const daily = positiveInt(process.env.CHECK_UP_DAILY_LIMIT) ?? LIMITS.check.sitePerDay;
  const monthly = positiveInt(process.env.CHECK_UP_MONTHLY_LIMIT) ?? LIMITS.check.sitePerMonth;
  const replyMonthly = positiveInt(process.env.REPLY_TOOL_MONTHLY_LIMIT) ?? LIMITS.reply.sitePerMonth;
  const replyDaily = positiveInt(process.env.REPLY_TOOL_DAILY_LIMIT) ?? LIMITS.reply.sitePerDay;
  return {
    check: { sitePerDay: daily, sitePerMonth: monthly },
    // Shares the check-up's budget (same Google charge), so the same caps.
    reviews: { sitePerDay: daily, sitePerMonth: monthly },
    lookup: { sitePerDay: daily * 5, sitePerMonth: Math.min(monthly * 5, LIMITS.lookup.sitePerMonth) },
    // Claude calls for the free reply generator (REPLY_TOOL_MONTHLY_LIMIT, REPLY_TOOL_DAILY_LIMIT).
    reply: { sitePerDay: replyDaily, sitePerMonth: replyMonthly },
  };
}

function positiveInt(value: string | undefined): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
