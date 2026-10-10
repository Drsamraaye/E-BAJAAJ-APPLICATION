import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { apiFetch } from "@/lib/api";
import { formatEtb } from "@bajaaj/shared";
import type { Ride } from "@/features/rides/types";
import { Card } from "@/components/Card";
import { LoadingState } from "@/components/LoadingState";

/** Earnings = gross fare, informational only: the driver keeps 100% of the
 *  fare in the MVP (platform revenue comes from driver subscriptions, not
 *  ride commission — see docs/payments.md). */
export default function DriverEarningsScreen() {
  const [rides, setRides] = useState<Ride[] | null>(null);

  useEffect(() => {
    apiFetch<{ rides: Ride[] }>("/api/rides").then(({ rides: r }) => setRides(r));
  }, []);

  if (!rides) return <LoadingState label="Loading earnings..." />;

  const completed = rides.filter((r) => r.status === "TRIP_COMPLETED");
  const total = completed.reduce((sum, r) => sum + (r.final_fare_santim ?? r.fare_quote_santim), 0);
  const today = completed.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString());
  const todayTotal = today.reduce((sum, r) => sum + (r.final_fare_santim ?? r.fare_quote_santim), 0);

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card className="mb-4">
        <Text className="text-xs text-gray-500">Today</Text>
        <Text className="text-2xl font-bold text-gray-900">{formatEtb(todayTotal)}</Text>
        <Text className="text-xs text-gray-400">{today.length} completed rides</Text>
      </Card>
      <Card>
        <Text className="text-xs text-gray-500">All time</Text>
        <Text className="text-2xl font-bold text-gray-900">{formatEtb(total)}</Text>
        <Text className="text-xs text-gray-400">{completed.length} completed rides</Text>
      </Card>
    </View>
  );
}
