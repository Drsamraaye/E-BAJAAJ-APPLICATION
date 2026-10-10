// Geocoding through OpenStreetMap's Nominatim service (reverse: coordinates -> address, search: text -> coordinates).
// MVP/development only: Nominatim's usage policy allows about 1 request per second, forbids autocomplete-style
// bulk use, and requires an identifying User-Agent. Replace with a paid/self-hosted geocoder before launch by
// implementing the same GeocodingProvider interface. Pure logic (no React Native imports) so it is unit tested.
import type { GeocodingProvider, LatLng } from "@/features/location/map-provider";

const BASE_URL = "https://nominatim.openstreetmap.org";
const ETHIOPIA_COUNTRY_CODE = "et";
const MAX_SEARCH_RESULTS = 5;
/** Bias search results towards the area around the map centre (about 50 km each way). */
const VIEWBOX_DEGREES = 0.45;

interface NominatimReverse {
  display_name?: string;
  name?: string;
  address?: Record<string, string | undefined>;
}
interface NominatimSearchItem {
  display_name?: string;
  lat?: string;
  lon?: string;
}

/** Short human label such as "Main Road, Kebele 03" instead of Nominatim's very long display_name. */
export function shortLabel(r: NominatimReverse): string | null {
  const a = r.address ?? {};
  const street = a.road ?? a.pedestrian ?? a.footway ?? r.name;
  const area = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.village ?? a.town ?? a.city;
  const parts = [street, area].filter((p): p is string => Boolean(p));
  if (parts.length > 0) return parts.join(", ");
  if (r.display_name) return r.display_name.split(",").slice(0, 2).join(",").trim() || null;
  return null;
}

export function parseSearchResults(items: NominatimSearchItem[]): { label: string; point: LatLng }[] {
  const results: { label: string; point: LatLng }[] = [];
  for (const item of items) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!item.display_name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    results.push({ label: item.display_name.split(",").slice(0, 3).join(",").trim(), point: { lat, lng } });
  }
  return results;
}

export function createNominatimGeocoder(userAgent: string, fetchImpl: typeof fetch = fetch): GeocodingProvider {
  const headers = { "User-Agent": userAgent, Accept: "application/json" };

  return {
    async reverseGeocode(point) {
      try {
        const url = `${BASE_URL}/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${point.lat}&lon=${point.lng}`;
        const res = await fetchImpl(url, { headers });
        if (!res.ok) return null;
        return shortLabel((await res.json()) as NominatimReverse);
      } catch {
        return null;
      }
    },

    async searchAddress(query, bias) {
      const q = query.trim();
      if (q.length < 3) return [];
      try {
        let url = `${BASE_URL}/search?format=jsonv2&limit=${MAX_SEARCH_RESULTS}&countrycodes=${ETHIOPIA_COUNTRY_CODE}&q=${encodeURIComponent(q)}`;
        if (bias) {
          const { lat, lng } = bias;
          url += `&viewbox=${lng - VIEWBOX_DEGREES},${lat + VIEWBOX_DEGREES},${lng + VIEWBOX_DEGREES},${lat - VIEWBOX_DEGREES}`;
        }
        const res = await fetchImpl(url, { headers });
        if (!res.ok) return [];
        return parseSearchResults((await res.json()) as NominatimSearchItem[]);
      } catch {
        return [];
      }
    },
  };
}
