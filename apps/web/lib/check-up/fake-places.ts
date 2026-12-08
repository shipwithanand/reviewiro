/**
 * Sample data for trying the check-up with no Google key
 * (CHECK_UP_FAKE_PLACES=1, development and screenshots only).
 */

import type { Place, PlacesClient } from "@reviewiro/google";

const days = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const photos = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `photo-${i}` }));
const review = (ago: number, relative: string, rating: number, name: string, text: string) => ({
  publishTime: days(ago),
  relativePublishTimeDescription: relative,
  rating,
  authorAttribution: { displayName: name },
  ...(text ? { text: { text }, originalText: { text } } : {}),
  googleMapsUri: "https://maps.google.com/?cid=1",
});
const week = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ open: { day }, close: { day } }));

const BISTRO: Place = {
  id: "FAKE_maple_street_bistro",
  displayName: { text: "Maple Street Bistro" },
  formattedAddress: "412 W Jefferson Ave, Naperville, IL 60540",
  location: { latitude: 41.7731, longitude: -88.1535 },
  primaryType: "restaurant",
  primaryTypeDisplayName: { text: "Restaurant" },
  businessStatus: "OPERATIONAL",
  nationalPhoneNumber: "(630) 555-0100",
  websiteUri: "https://example.com",
  googleMapsUri: "https://maps.google.com/?cid=1",
  utcOffsetMinutes: -360,
  regularOpeningHours: { periods: week },
  currentOpeningHours: { specialDays: [] },
  rating: 4.6,
  userRatingCount: 64,
  reviews: [
    review(140, "4 months ago", 5, "Jenna Morales", "Best brunch in Naperville, hands down. The lemon ricotta pancakes were unreal and our server Tyler kept the coffee coming. We'll be back with the whole family."),
    review(200, "6 months ago", 2, "Mark T.", "Waited 40 minutes for a table even though we had a reservation, and the eggs came out cold. Nice place but the service on Sunday was a mess."),
    review(320, "10 months ago", 4, "Priya Shah", "Lovely patio and great coffee. The avocado toast was a bit small for the price but everything tasted fresh."),
    review(330, "10 months ago", 5, "Diego Ramírez", "¡Excelente lugar! Los chilaquiles estaban deliciosos y el personal muy amable. Volveremos pronto."),
    review(360, "a year ago", 5, "Sam K.", ""),
  ],
  photos: photos(7),
};

/** A profile that passes every check, for seeing the 100% page. */
export const STRONG_ID = "FAKE_harbor_lane_kitchen";
const STRONG: Place = {
  ...BISTRO,
  id: STRONG_ID,
  displayName: { text: "Harbor Lane Kitchen" },
  formattedAddress: "88 Water St, Naperville, IL 60540",
  primaryType: "brunch_restaurant",
  primaryTypeDisplayName: { text: "Brunch restaurant" },
  rating: 4.8,
  userRatingCount: 512,
  reviews: [
    review(3, "3 days ago", 5, "Alex Chen", "Fantastic crab benedict and the friendliest staff. Worth the drive."),
    review(9, "a week ago", 5, "Rosa M.", "Our go-to Sunday spot. Never disappoints."),
    review(20, "3 weeks ago", 3, "Chris P.", "Food was good but it was really loud and hard to talk."),
  ],
  photos: photos(10),
};

const neighbor = (id: string, name: string, type: string, label: string, rating: number, count: number): Place => ({
  id,
  displayName: { text: name },
  primaryType: type,
  primaryTypeDisplayName: { text: label },
  rating,
  userRatingCount: count,
  currentOpeningHours: { specialDays: [] },
  photos: photos(10),
});

const NEIGHBORS = [
  neighbor("FAKE_n1", "Sunny Side Kitchen", "brunch_restaurant", "Brunch restaurant", 4.7, 268),
  neighbor("FAKE_n2", "The Early Bird Cafe", "breakfast_restaurant", "Breakfast restaurant", 4.8, 191),
  neighbor("FAKE_n3", "Juniper Table", "brunch_restaurant", "Brunch restaurant", 4.6, 177),
];

export const fakePlacesClient: PlacesClient = {
  async searchText(query, options) {
    await new Promise((r) => setTimeout(r, 400));
    if (options.near) return [...NEIGHBORS, BISTRO, STRONG].slice(0, options.limit);
    return [
      BISTRO,
      STRONG,
      { ...BISTRO, id: "FAKE_maple_street_bakery", displayName: { text: "Maple Street Bakery" }, formattedAddress: "1880 Ogden Ave, Aurora, IL 60504", primaryTypeDisplayName: { text: "Bakery" } },
    ].slice(0, options.limit);
  },
  async getPlace(placeId) {
    await new Promise((r) => setTimeout(r, 900));
    return placeId === BISTRO.id ? BISTRO : placeId === STRONG_ID ? STRONG : null;
  },
};
