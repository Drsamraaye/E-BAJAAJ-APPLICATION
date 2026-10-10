// Asks the server for the distance, time and fare of a trip before the passenger confirms it.
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { LatLng } from "@/features/location/map-provider";

export interface RideEstimate {
  fareSantim: number;
  distanceMeters: number;
  durationSeconds: number;
  /** "road" = real routing; "estimate" = straight-line approximation (routing service unavailable). */
  routeSource: "road" | "estimate";
}

export function useRideEstimate(pickup: LatLng | null, dropoff: LatLng | null) {
  const [estimate, setEstimate] = useState<RideEstimate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pickup || !dropoff) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setEstimate(null);
    apiFetch<RideEstimate>("/api/rides/estimate", { method: "POST", body: JSON.stringify({ pickup, dropoff }) })
      .then((e) => !cancelled && setEstimate(e))
      .catch((err: unknown) => !cancelled && setError(err instanceof Error ? err.message : "Could not get the fare"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [pickup, dropoff]);

  return { estimate, error, loading };
}
