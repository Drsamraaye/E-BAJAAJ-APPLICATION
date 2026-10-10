import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Ride } from "./types";

/**
 * Polls a ride's status every few seconds. Supabase Realtime (Postgres
 * Changes) is the long-term plan for this; polling is a reliable fallback
 * that also works through flaky connections without managing a socket.
 */
export function useRidePolling(rideId: string | null, intervalMs = 4000) {
  const [ride, setRide] = useState<Ride | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!rideId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      try {
        const { ride: r } = await apiFetch<{ ride: Ride }>(`/api/rides/${rideId}`);
        if (!cancelled) {
          setRide(r);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not refresh ride");
      } finally {
        if (!cancelled) timer = setTimeout(tick, intervalMs);
      }
    }
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rideId, intervalMs]);

  return { ride, error };
}
