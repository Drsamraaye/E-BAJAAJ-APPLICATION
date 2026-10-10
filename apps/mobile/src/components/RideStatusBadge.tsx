// Coloured pill showing a ride's status in plain language.
import { Text, View } from "react-native";
import type { RideStatus } from "@bajaaj/shared";

const LABELS: Record<RideStatus, string> = {
  SEARCHING_FOR_DRIVER: "Finding a driver",
  DRIVER_ACCEPTED: "Driver on the way",
  DRIVER_ARRIVED: "Driver has arrived",
  TRIP_STARTED: "Trip in progress",
  TRIP_COMPLETED: "Trip completed",
  CANCELLED_BY_PASSENGER: "Cancelled by you",
  CANCELLED_BY_DRIVER: "Cancelled by driver",
  CANCELLED_BY_SYSTEM: "Cancelled",
};
const COLORS: Record<RideStatus, string> = {
  SEARCHING_FOR_DRIVER: "bg-yellow-100 text-yellow-700",
  DRIVER_ACCEPTED: "bg-blue-100 text-blue-700",
  DRIVER_ARRIVED: "bg-blue-100 text-blue-700",
  TRIP_STARTED: "bg-indigo-100 text-indigo-700",
  TRIP_COMPLETED: "bg-green-100 text-green-700",
  CANCELLED_BY_PASSENGER: "bg-red-100 text-red-700",
  CANCELLED_BY_DRIVER: "bg-red-100 text-red-700",
  CANCELLED_BY_SYSTEM: "bg-red-100 text-red-700",
};

export function RideStatusBadge({ status }: { status: RideStatus }) {
  return (
    <View className={`self-start rounded-full px-3 py-1 ${COLORS[status]}`}>
      <Text className="text-xs font-semibold">{LABELS[status]}</Text>
    </View>
  );
}
