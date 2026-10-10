// Server-side route distance/duration. Uses an OSRM-compatible routing service when
// reachable and otherwise falls back to a straight-line estimate, always telling the
// caller which one it got. Kept free of Next.js-only imports so it can be unit tested.

export interface Point {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  /** "road" = real routing result; "estimate" = straight line fallback. */
  source: "road" | "estimate";
}

const EARTH_RADIUS_M = 6_371_000;
/** Roads are longer than straight lines; this factor approximates that when routing is unavailable. */
const DETOUR_FACTOR = 1.3;
const FALLBACK_SPEED_KMH = 20;
const ROUTING_TIMEOUT_MS = 4000;
/** Public demo server: no uptime guarantee, fine for development only. Set OSRM_BASE_URL in production. */
const DEFAULT_OSRM_BASE_URL = "https://router.project-osrm.org";

export function haversineMeters(a: Point, b: Point): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function estimateRoute(from: Point, to: Point): RouteResult {
  const distanceMeters = Math.round(haversineMeters(from, to) * DETOUR_FACTOR);
  const durationSeconds = Math.round((distanceMeters / 1000 / FALLBACK_SPEED_KMH) * 3600);
  return { distanceMeters, durationSeconds, source: "estimate" };
}

interface OsrmResponse {
  code?: string;
  routes?: { distance?: number; duration?: number }[];
}

export async function getRoute(
  from: Point,
  to: Point,
  options: { baseUrl?: string; fetchImpl?: typeof fetch } = {},
): Promise<RouteResult> {
  const baseUrl = options.baseUrl ?? process.env.OSRM_BASE_URL ?? DEFAULT_OSRM_BASE_URL;
  const doFetch = options.fetchImpl ?? fetch;
  // OSRM expects longitude,latitude order.
  const url = `${baseUrl}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;

  try {
    const res = await doFetch(url, { signal: AbortSignal.timeout(ROUTING_TIMEOUT_MS) });
    if (!res.ok) return estimateRoute(from, to);
    const body = (await res.json()) as OsrmResponse;
    const route = body.routes?.[0];
    if (body.code !== "Ok" || route?.distance === undefined || route.duration === undefined) {
      return estimateRoute(from, to);
    }
    return {
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
      source: "road",
    };
  } catch {
    return estimateRoute(from, to);
  }
}
