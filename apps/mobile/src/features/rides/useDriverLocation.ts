// Polls the assigned driver's last known position so the passenger can follow them on the map.
// Reads driver_locations directly: RLS only returns the row while the caller shares an active ride with that driver.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { LatLng } from "@/features/location/map-provider";

const POLL_MS = 5000;
/** A position older than this is shown as stale rather than as a live location. */
const STALE_AFTER_MS = 90_000;

export function useDriverLocation(driverId: string | null) {
  const [point, setPoint] = useState<LatLng | null>(null);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    if (!driverId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      const { data } = await supabase
        .from("driver_locations")
        .select("lat, lng, updated_at")
        .eq("driver_id", driverId)
        .maybeSingle();
      if (!cancelled && data) {
        setPoint({ lat: data.lat, lng: data.lng });
        setStale(Date.now() - new Date(data.updated_at).getTime() > STALE_AFTER_MS);
      }
      if (!cancelled) timer = setTimeout(tick, POLL_MS);
    }
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [driverId]);

  return { point, stale };
}
