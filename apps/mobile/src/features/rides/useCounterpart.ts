// Loads the other person on a ride (driver details for the passenger, passenger details for the driver) once.
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export interface Counterpart {
  full_name: string;
  phone: string | null;
  plate_number: string | null;
  vehicle_model: string | null;
  vehicle_color: string | null;
  avg_rating: number | null;
  rating_count: number | null;
}

export function useCounterpart(rideId: string | null, enabled: boolean) {
  // Remember which ride the data belongs to, so a new ride never shows the previous ride's person.
  const [loaded, setLoaded] = useState<{ rideId: string; person: Counterpart | null } | null>(null);
  const alreadyLoaded = loaded?.rideId === rideId;

  useEffect(() => {
    if (!rideId || !enabled || alreadyLoaded) return;
    let cancelled = false;
    apiFetch<{ counterpart: Counterpart | null }>(`/api/rides/${rideId}/counterpart`)
      .then((r) => !cancelled && setLoaded({ rideId, person: r.counterpart }))
      .catch(() => undefined); // non-critical: the screen still works without contact details
    return () => {
      cancelled = true;
    };
  }, [rideId, enabled, alreadyLoaded]);

  return alreadyLoaded ? loaded.person : null;
}
