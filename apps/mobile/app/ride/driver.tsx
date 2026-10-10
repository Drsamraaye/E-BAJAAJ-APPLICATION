// Passenger screen after a driver accepts: live map with the driver's position and the pickup point,
// driver/vehicle details with a call button, and a cancel option until the trip starts.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { apiFetch } from "@/lib/api";
import { useCounterpart } from "@/features/rides/useCounterpart";
import { useDriverLocation } from "@/features/rides/useDriverLocation";
import { useRidePolling } from "@/features/rides/useRidePolling";
import { Button } from "@/components/Button";
import { CounterpartCard } from "@/components/CounterpartCard";
import { LoadingState } from "@/components/LoadingState";
import { MapView, type MapMarker } from "@/components/MapView";
import { RideStatusBadge } from "@/components/RideStatusBadge";

export default function DriverAssignedScreen() {
  const { rideId } = useLocalSearchParams<{ rideId: string }>();
  const { ride } = useRidePolling(rideId ?? null);
  const driver = useCounterpart(rideId ?? null, ride !== null);
  const { point: driverPoint, stale } = useDriverLocation(ride?.driver_id ?? null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!ride) return;
    if (ride.status === "TRIP_STARTED") {
      router.replace({ pathname: "/ride/active", params: { rideId: ride.id } });
    } else if (ride.status.startsWith("CANCELLED")) {
      router.replace("/(passenger)/home");
    }
  }, [ride]);

  async function handleCancel() {
    if (!rideId) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/rides/${rideId}/cancel`, { method: "POST", body: JSON.stringify({}) });
      router.replace("/(passenger)/home");
    } finally {
      setCancelling(false);
    }
  }

  if (!ride) return <LoadingState label="Loading your ride..." />;

  const pickup = { lat: ride.pickup_lat, lng: ride.pickup_lng };
  const markers: MapMarker[] = [{ id: "pickup", point: pickup, title: "Pickup", color: "green" }];
  if (driverPoint) markers.push({ id: "driver", point: driverPoint, title: "Your driver", color: "orange" });

  return (
    <View className="flex-1 bg-gray-50">
      <View className="flex-1">
        <MapView center={driverPoint ?? pickup} markers={markers} />
      </View>
      <View className="gap-3 p-5">
        <RideStatusBadge status={ride.status} />
        <Text className="text-base font-semibold text-gray-900">
          {ride.status === "DRIVER_ARRIVED" ? "Your driver has arrived" : "Your driver is on the way"}
        </Text>
        {stale && <Text className="text-xs text-yellow-700">Driver location is not updating right now.</Text>}
        {!driverPoint && <Text className="text-xs text-gray-400">Waiting for the driver's location...</Text>}
        {driver && <CounterpartCard person={driver} role="driver" />}
        <Button label="Cancel ride" variant="outline" onPress={handleCancel} loading={cancelling} />
      </View>
    </View>
  );
}
