// Map/location abstraction. Screens depend on these interfaces and on components/MapView.tsx, never on a
// specific map SDK or geocoding service, so a provider can be swapped by changing this file and MapView.tsx.
import { createNominatimGeocoder } from "@/lib/nominatim";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface GeocodingProvider {
  /** Coordinates -> short readable address, or null when unknown/unavailable. */
  reverseGeocode(point: LatLng): Promise<string | null>;
  /** Free text -> candidate places (empty when nothing found or offline). */
  searchAddress(query: string, bias?: LatLng): Promise<{ label: string; point: LatLng }[]>;
}

/** Map centre used only when GPS is unavailable or permission was denied (Jijiga, Somali Region). */
export const FALLBACK_CENTER: LatLng = { lat: 9.35, lng: 42.8 };

/** Required by Nominatim's usage policy: identify the app. Set EXPO_PUBLIC_GEOCODER_USER_AGENT with a contact. */
const USER_AGENT = process.env.EXPO_PUBLIC_GEOCODER_USER_AGENT ?? "Bajaaj-app";

export const geocoder: GeocodingProvider = createNominatimGeocoder(USER_AGENT);

/** Distance in metres between two points (used to avoid redundant map moves and same-place trips). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
