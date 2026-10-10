// List item summarising one ride: status, route, fare and date.
import { Text, View } from "react-native";
import { formatEtb } from "@bajaaj/shared";
import type { RideStatus } from "@bajaaj/shared";
import { RideStatusBadge } from "./RideStatusBadge";
import { Card } from "./Card";

export interface RideSummary {
  id: string;
  status: RideStatus;
  pickupAddress: string | null;
  dropoffAddress: string | null;
  fareSantim: number;
  createdAt: string;
}

export function RideCard({ ride }: { ride: RideSummary }) {
  return (
    <Card className="mb-3">
      <View className="mb-2 flex-row items-center justify-between">
        <RideStatusBadge status={ride.status} />
        <Text className="text-xs text-gray-400">{new Date(ride.createdAt).toLocaleString()}</Text>
      </View>
      <Text className="text-sm text-gray-700" numberOfLines={1}>
        {ride.pickupAddress ?? "Pickup"} → {ride.dropoffAddress ?? "Dropoff"}
      </Text>
      <Text className="mt-1 text-base font-semibold text-gray-900">{formatEtb(ride.fareSantim)}</Text>
    </Card>
  );
}
