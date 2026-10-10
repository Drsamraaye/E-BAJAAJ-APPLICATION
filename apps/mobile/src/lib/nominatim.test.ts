// Unit tests for the Nominatim geocoder: label shortening, search parsing, and failure handling.
import { describe, expect, it } from "vitest";
import { createNominatimGeocoder, parseSearchResults, shortLabel } from "./nominatim";

function fakeFetch(body: unknown, ok = true): typeof fetch {
  return (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
}

describe("nominatim", () => {
  it("builds a short label from street and area", () => {
    expect(shortLabel({ address: { road: "Airport Road", suburb: "Kebele 03", city: "Jijiga" } })).toBe(
      "Airport Road, Kebele 03",
    );
  });

  it("falls back to the first parts of display_name", () => {
    expect(shortLabel({ display_name: "Some Place, Jijiga, Somali Region, Ethiopia" })).toBe("Some Place, Jijiga");
  });

  it("returns null when there is nothing to show", () => {
    expect(shortLabel({})).toBeNull();
  });

  it("parses search results and skips invalid rows", () => {
    const out = parseSearchResults([
      { display_name: "Market, Jijiga, Somali Region, Ethiopia", lat: "9.35", lon: "42.8" },
      { display_name: "Broken", lat: "abc", lon: "42.8" },
      { lat: "9", lon: "42" },
    ]);
    expect(out).toEqual([{ label: "Market, Jijiga, Somali Region", point: { lat: 9.35, lng: 42.8 } }]);
  });

  it("does not search for very short queries", async () => {
    let called = false;
    const geo = createNominatimGeocoder("test", (async () => {
      called = true;
      return { ok: true, json: async () => [] };
    }) as unknown as typeof fetch);
    expect(await geo.searchAddress("ab")).toEqual([]);
    expect(called).toBe(false);
  });

  it("returns empty/null instead of throwing on network failure", async () => {
    const failing = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    const geo = createNominatimGeocoder("test", failing);
    expect(await geo.reverseGeocode({ lat: 9, lng: 42 })).toBeNull();
    expect(await geo.searchAddress("jijiga market")).toEqual([]);
  });

  it("reverse geocodes through the service", async () => {
    const geo = createNominatimGeocoder("test", fakeFetch({ address: { road: "Main Road", town: "Jijiga" } }));
    expect(await geo.reverseGeocode({ lat: 9.35, lng: 42.8 })).toBe("Main Road, Jijiga");
  });
});
