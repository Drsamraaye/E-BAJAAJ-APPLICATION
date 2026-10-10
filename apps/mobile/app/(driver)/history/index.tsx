// Driver ride history list.
import { useEffect, useState } from "react";
import { FlatList } from "react-native";
import { apiFetch } from "@/lib/api";
import type { Ride } from "@/features/rides/types";
import { RideCard } from "@/components/RideCard";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";

export default function DriverHistoryScreen() {
  const [rides, setRides] = useState<Ride[] | null>(null);

  useEffect(() => {
    apiFetch<{ rides: Ride[] }>("/api/rides").then(({ rides: r }) => setRides(r));
  }, []);

  if (!rides) return <LoadingState label="Loading history..." />;
  if (rides.length === 0) return <EmptyState title="No rides yet" />;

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
    />
  );
}
