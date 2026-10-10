import { useEffect, useRef } from "react";
import * as Location from "expo-location";
import { apiFetch } from "@/lib/api";

const MIN_INTERVAL_MS = 7000;
const MIN_DISTANCE_M = 25;

/** Drivers only: watches position and pushes it to the backend, throttled by
 *  both time and distance to limit battery drain and database writes
 *  (see architecture notes on realtime location). Call only while ONLINE. */
export function useLocationTracking(enabled: boolean) {
  const subRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    if (!enabled) {
      subRef.current?.remove();
      subRef.current = null;
      return;
    }

    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted" || cancelled) return;

      subRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: MIN_INTERVAL_MS,
          distanceInterval: MIN_DISTANCE_M,
        },
        (loc) => {
          apiFetch("/api/drivers/location", {
            method: "POST",
            body: JSON.stringify({
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              heading: loc.coords.heading ?? undefined,
              speedMps: loc.coords.speed ?? undefined,
            }),
          }).catch((err) => console.warn("Failed to push location", err));
        },
      );
    })();

    return () => {
      cancelled = true;
      subRef.current?.remove();
      subRef.current = null;
    };
  }, [enabled]);
}
