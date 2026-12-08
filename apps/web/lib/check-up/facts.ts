/**
 * Turns what the Places API returns into the plain facts the check-up grades.
 * Nothing here is stored: it lives for one request.
 */

import { type NeighborFacts, type ProfileFacts, isoDate } from "@reviewiro/core";
import type { Place } from "@reviewiro/google";

export function profileFacts(place: Place): ProfileFacts {
  return {
    name: place.displayName?.text ?? "Your business",
    address: place.formattedAddress ?? null,
    serviceArea: place.pureServiceAreaBusiness === true,
    primaryType: place.primaryType ?? null,
    primaryTypeLabel: place.primaryTypeDisplayName?.text ?? null,
    status: place.businessStatus ?? null,
    phone: place.nationalPhoneNumber ?? null,
    website: place.websiteUri ?? null,
    openDays: openDays(place),
    specialHourDates: specialHourDates(place),
    rating: place.rating ?? null,
    reviewCount: place.userRatingCount ?? 0,
    reviewDates: (place.reviews ?? []).map((r) => r.publishTime ?? "").filter(Boolean),
    photoCount: place.photos?.length ?? 0,
  };
}

export function neighborFacts(place: Place): NeighborFacts {
  return {
    name: place.displayName?.text ?? "",
    primaryType: place.primaryType ?? null,
    primaryTypeLabel: place.primaryTypeDisplayName?.text ?? null,
    rating: place.rating ?? null,
    reviewCount: place.userRatingCount ?? 0,
    specialHourDates: specialHourDates(place),
    photoCount: place.photos?.length ?? 0,
  };
}

/** Days of the week with opening hours, or null when none are set. */
function openDays(place: Place): number | null {
  const periods = place.regularOpeningHours?.periods;
  if (!periods || periods.length === 0) return null;
  // Open 24 hours is a single period with no close time.
  if (periods.length === 1 && !periods[0]!.close) return 7;
  const days = new Set(periods.map((p) => p.open?.day).filter((d): d is number => typeof d === "number"));
  return days.size || null;
}

function specialHourDates(place: Place): string[] {
  return (place.currentOpeningHours?.specialDays ?? [])
    .map((s) => (s.date ? isoDate(s.date.year, s.date.month, s.date.day) : ""))
    .filter(Boolean);
}

/** Today's date where the business is, from its offset from UTC. */
export function todayAt(utcOffsetMinutes: number | undefined, now: Date = new Date()): string {
  const local = new Date(now.getTime() + (utcOffsetMinutes ?? -360) * 60_000);
  return local.toISOString().slice(0, 10);
}
