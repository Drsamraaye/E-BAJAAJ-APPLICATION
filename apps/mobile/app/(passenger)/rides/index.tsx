// Passenger ride history with pull-to-refresh, loading, empty and error states.
import { useEffect, useState } from "react";
import { FlatList, RefreshControl } from "react-native";
import { apiFetch } from "@/lib/api";
import type { Ride } from "@/features/rides/types";
import { RideCard } from "@/components/RideCard";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";

export default function PassengerRidesScreen() {
  const [rides, setRides] = useState<Ride[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const { rides: r } = await apiFetch<{ rides: Ride[] }>("/api/rides");
      setRides(r);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load rides");
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!rides) return <LoadingState label="Loading your rides..." />;
  if (rides.length === 0) return <EmptyState title="No rides yet" subtitle="Your ride history will show up here." />;

  return (
    <FlatList
      className="bg-gray-50"
      contentContainerClassName="p-5"
      data={rides}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => (
        <RideCard
          ride={{
            id: item.id,
            status: item.status,
            pickupAddress: item.pickup_address,
            dropoffAddress: item.dropoff_address,
            fareSantim: item.final_fare_santim ?? item.fare_quote_santim,
            createdAt: item.created_at,
          }}
        />
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    />
  );
}
