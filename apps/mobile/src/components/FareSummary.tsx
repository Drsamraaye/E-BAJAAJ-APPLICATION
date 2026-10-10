// Shows the estimated fare and distance for a ride before confirming.
import { Text, View } from "react-native";
import { formatEtb } from "@bajaaj/shared";

export function FareSummary({ fareSantim, distanceM }: { fareSantim: number; distanceM: number }) {
  return (
    <View className="flex-row items-center justify-between rounded-xl bg-gray-50 p-4">
      <View>
        <Text className="text-xs text-gray-500">Estimated fare</Text>
        <Text className="text-2xl font-bold text-gray-900">{formatEtb(fareSantim)}</Text>
      </View>
      <Text className="text-sm text-gray-500">{(distanceM / 1000).toFixed(1)} km</Text>
    </View>
  );
}
