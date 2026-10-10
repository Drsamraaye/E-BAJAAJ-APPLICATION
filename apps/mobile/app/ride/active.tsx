// Passenger screen while the trip is in progress; moves to the completed screen automatically.
import { useEffect } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useRidePolling } from "@/features/rides/useRidePolling";
import { RideStatusBadge } from "@/components/RideStatusBadge";
import { Card } from "@/components/Card";

export default function ActiveTripScreen() {
  const { rideId } = useLocalSearchParams<{ rideId: string }>();
  const { ride } = useRidePolling(rideId ?? null);

  useEffect(() => {
    if (ride?.status === "TRIP_COMPLETED") {
      router.replace({ pathname: "/ride/completed", params: { rideId: ride.id } });
    }
  }, [ride]);

  if (!ride) return null;

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card>
        <RideStatusBadge status={ride.status} />
        <Text className="mt-3 text-lg font-semibold text-gray-900">Trip in progress</Text>
        <Text className="mt-1 text-sm text-gray-500">Enjoy your ride. Payment is handled directly with your driver.</Text>
      </Card>
    </View>
  );
}
