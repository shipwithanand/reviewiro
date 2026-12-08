import { describe, expect, it, vi } from "vitest";
import { DETAILS_FIELDS, createPlacesClient, isPlaceId } from "./places";

function fakeFetch(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe("createPlacesClient", () => {
  it("sends the key and field mask, and biases the search near a point", async () => {
    const fetchImpl = fakeFetch({ places: [{ id: "a" }, { id: "b" }, { id: "c" }] });
    const client = createPlacesClient("key-123", fetchImpl);
    const places = await client.searchText("brunch", {
      fields: ["places.id", "places.rating"],
      limit: 2,
      near: { latitude: 41.7, longitude: -88.1, radiusMeters: 5000 },
    });
    expect(places.map((p) => p.id)).toEqual(["a", "b"]);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://places.googleapis.com/v1/places:searchText");
    expect(init.headers).toMatchObject({ "X-Goog-Api-Key": "key-123", "X-Goog-FieldMask": "places.id,places.rating" });
    expect(JSON.parse(init.body as string)).toMatchObject({
      textQuery: "brunch",
      pageSize: 2,
      locationBias: { circle: { center: { latitude: 41.7, longitude: -88.1 }, radius: 5000 } },
    });
  });

  it("returns null for a place that doesn't exist or a bad id", async () => {
    const client = createPlacesClient("k", fakeFetch({ error: {} }, 404));
    expect(await client.getPlace("ChIJ_does_not_exist", DETAILS_FIELDS)).toBeNull();
    expect(await client.getPlace("../../etc", DETAILS_FIELDS)).toBeNull();
  });

  it("throws on other errors", async () => {
    const client = createPlacesClient("k", fakeFetch({ error: { message: "quota" } }, 429));
    await expect(client.searchText("x", { fields: ["places.id"], limit: 1 })).rejects.toThrow(/429/);
  });
});

describe("isPlaceId", () => {
  it("accepts Google's ids and rejects anything else", () => {
    expect(isPlaceId("ChIJN1t_tDeuEmsRUsoyG83frY4")).toBe(true);
    expect(isPlaceId("abc")).toBe(false);
    expect(isPlaceId("ChIJN1t/tDeuEmsRUsoyG83frY4")).toBe(false);
  });
});
