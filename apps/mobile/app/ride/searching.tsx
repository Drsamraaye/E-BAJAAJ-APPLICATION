// Passenger waiting screen while a driver is found; offers cancel; advances when a driver accepts.
import { useEffect } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useRidePolling } from "@/features/rides/useRidePolling";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/Button";
import { LoadingState } from "@/components/LoadingState";

export default function SearchingScreen() {
  const { rideId } = useLocalSearchParams<{ rideId: string }>();
  const { ride, error } = useRidePolling(rideId ?? null);

  useEffect(() => {
    if (!ride) return;
    if (ride.status === "DRIVER_ACCEPTED") {
      router.replace({ pathname: "/ride/driver", params: { rideId: ride.id } });
    } else if (ride.status.startsWith("CANCELLED")) {
      router.replace("/(passenger)/home");
    }
  }, [ride]);

  async function handleCancel() {
    if (!rideId) return;
    await apiFetch(`/api/rides/${rideId}/cancel`, { method: "POST", body: JSON.stringify({}) });
    router.replace("/(passenger)/home");
  }

  if (error) return <Text className="p-5 text-red-600">{error}</Text>;

  return (
    <View className="flex-1 bg-white">
      <LoadingState label="Looking for a nearby driver..." />
      <View className="p-5">
        <Button label="Cancel request" variant="outline" onPress={handleCancel} />
      </View>
    </View>
  );
}
