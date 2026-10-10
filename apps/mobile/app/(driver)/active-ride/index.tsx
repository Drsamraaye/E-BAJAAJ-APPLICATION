// Driver's current ride: map with pickup/drop-off, passenger details, a Navigate button that opens the phone's
// maps app, the next action (arrived / start / complete) and cash-payment confirmation.
import { useCallback, useEffect, useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { apiFetch } from "@/lib/api";
import type { Ride } from "@/features/rides/types";
import { useCounterpart } from "@/features/rides/useCounterpart";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CounterpartCard } from "@/components/CounterpartCard";
import { EmptyState } from "@/components/EmptyState";
import { MapView, type MapMarker } from "@/components/MapView";
import { RideStatusBadge } from "@/components/RideStatusBadge";

const ACTIVE_STATUSES: Ride["status"][] = ["DRIVER_ACCEPTED", "DRIVER_ARRIVED", "TRIP_STARTED"];
const POLL_MS = 5000;

const NEXT_STEP: Partial<Record<Ride["status"], { label: string; endpoint: string }>> = {
  DRIVER_ACCEPTED: { label: "I have arrived", endpoint: "arrived" },
  DRIVER_ARRIVED: { label: "Start trip", endpoint: "start" },
  TRIP_STARTED: { label: "Complete trip", endpoint: "complete" },
};

export default function DriverActiveRideScreen() {
  const [ride, setRide] = useState<Ride | null>(null);
  // The ride that just finished stays on screen so the driver can confirm the cash payment.
  const [finished, setFinished] = useState<Ride | null>(null);
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = ride ?? finished;
  const passenger = useCounterpart(shown?.id ?? null, shown !== null);

  const load = useCallback(async () => {
    try {
      const { rides } = await apiFetch<{ rides: Ride[] }>("/api/rides");
      setRide(rides.find((r) => ACTIVE_STATUSES.includes(r.status)) ?? null);
    } catch {
      // keep showing the last known ride; the next poll will retry
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  if (!shown) return <EmptyState title="No active ride" subtitle="Accept a request to see it here." />;

  const step = NEXT_STEP[shown.status];
  const headingToPickup = shown.status === "DRIVER_ACCEPTED" || shown.status === "DRIVER_ARRIVED";
  const target = headingToPickup
    ? { lat: shown.pickup_lat, lng: shown.pickup_lng }
    : { lat: shown.dropoff_lat, lng: shown.dropoff_lng };
  const markers: MapMarker[] = [
    { id: "pickup", point: { lat: shown.pickup_lat, lng: shown.pickup_lng }, title: "Pickup", color: "green" },
    { id: "dropoff", point: { lat: shown.dropoff_lat, lng: shown.dropoff_lng }, title: "Drop-off", color: "red" },
  ];

  async function advance() {
    if (!step || !shown) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/rides/${shown.id}/${step.endpoint}`, { method: "POST" });
      if (step.endpoint === "complete") {
        setPaid(false);
        setFinished({ ...shown, status: "TRIP_COMPLETED" });
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the ride");
    } finally {
      setBusy(false);
    }
  }

  async function confirmCashPayment() {
    if (!shown) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/rides/${shown.id}/payment`, { method: "POST", body: JSON.stringify({ method: "CASH" }) });
      setPaid(true);
      setFinished(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm payment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View style={{ height: 240 }}>
        <MapView center={target} markers={markers} showUserLocation />
      </View>
      <ScrollView contentContainerClassName="gap-3 p-5">
        <Card>
          <RideStatusBadge status={shown.status} />
          <Text className="mt-3 text-base text-gray-700">
            {shown.pickup_address ?? "Pickup"} → {shown.dropoff_address ?? "Drop-off"}
          </Text>
          {headingToPickup || shown.status === "TRIP_STARTED" ? (
            <Button
              className="mt-3"
              label={headingToPickup ? "Navigate to pickup" : "Navigate to drop-off"}
              variant="secondary"
              onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`)}
            />
          ) : null}
          {step && <Button className="mt-3" label={step.label} onPress={advance} loading={busy} />}
          {shown.status === "TRIP_COMPLETED" && !paid && (
            <Button className="mt-3" label="Confirm cash received" onPress={confirmCashPayment} loading={busy} />
          )}
          {error && <Text className="mt-2 text-sm text-red-600">{error}</Text>}
        </Card>
        {passenger && <CounterpartCard person={passenger} role="passenger" />}
      </ScrollView>
    </View>
  );
}
