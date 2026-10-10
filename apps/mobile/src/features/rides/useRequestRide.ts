// Confirms a ride: sends pickup/dropoff to the server with a fresh idempotency key so a retry on a flaky
// network returns the same ride instead of creating a duplicate. Fare and route are computed server-side.
import { useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { apiFetch } from "@/lib/api";
import type { LatLng } from "@/features/location/map-provider";
import type { Ride } from "./types";

export function useRequestRide() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Reused across retries of the SAME trip so the server can de-duplicate; reset after success.
  const keyRef = useRef<string | null>(null);

  async function requestRide(pickup: LatLng, dropoff: LatLng, pickupAddress?: string, dropoffAddress?: string) {
    setLoading(true);
    setError(null);
    keyRef.current ??= randomUUID();
    try {
      const { ride } = await apiFetch<{ ride: Ride }>("/api/rides", {
        method: "POST",
        body: JSON.stringify({ pickup, dropoff, pickupAddress, dropoffAddress, idempotencyKey: keyRef.current }),
      });
      keyRef.current = null;
      return ride;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request a ride");
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { requestRide, loading, error };
}
