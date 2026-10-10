import { useCallback, useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { router } from "expo-router";
import { formatEtb } from "@bajaaj/shared";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";

interface Offer {
  ride_id: string;
  expires_at: string;
  rides: {
    pickup_address: string | null;
    dropoff_address: string | null;
    estimated_distance_m: number;
    fare_quote_santim: number;
  };
}

const POLL_MS = 4000;

/** Pending ride offers for this driver, refreshed every few seconds.
 *  Accept is atomic server-side: if another driver wins first, the API
 *  returns an error and the offer disappears on the next refresh. */
export default function DriverRequestsScreen() {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { offers: o } = await apiFetch<{ offers: Offer[] }>("/api/drivers/offers");
      setOffers(o);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load requests");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  async function respond(rideId: string, action: "accept" | "reject") {
    setBusyId(rideId);
    setActionError(null);
    try {
      await apiFetch(`/api/rides/${rideId}/${action}`, { method: "POST" });
      if (action === "accept") router.replace("/(driver)/active-ride");
      else await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "That request is no longer available");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  if (error && !offers) return <ErrorState message={error} onRetry={load} />;
  if (!offers) return <LoadingState label="Checking for requests..." />;
  if (offers.length === 0) {
    return <EmptyState title="No pending requests" subtitle="New ride requests appear here while you're online." />;
  }

  return (
    <View className="flex-1 bg-gray-50">
      {actionError && <Text className="p-4 text-sm text-red-600">{actionError}</Text>}
      <FlatList
        contentContainerClassName="p-5"
        data={offers}
        keyExtractor={(o) => o.ride_id}
        renderItem={({ item }) => (
          <Card className="mb-3">
            <Text className="text-base font-semibold text-gray-900">
              {item.rides.pickup_address ?? "Pickup"} → {item.rides.dropoff_address ?? "Dropoff"}
            </Text>
            <Text className="mb-3 mt-1 text-sm text-gray-500">
              {(item.rides.estimated_distance_m / 1000).toFixed(1)} km · {formatEtb(item.rides.fare_quote_santim)}
            </Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button label="Decline" variant="outline" disabled={busyId === item.ride_id}
                  onPress={() => respond(item.ride_id, "reject")} />
              </View>
              <View className="flex-1">
                <Button label="Accept" loading={busyId === item.ride_id}
                  onPress={() => respond(item.ride_id, "accept")} />
              </View>
            </View>
          </Card>
        )}
      />
    </View>
  );
}
