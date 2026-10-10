// Full-screen spinner with a label, shown while data loads.
import { ActivityIndicator, Text, View } from "react-native";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-white">
      <ActivityIndicator size="large" color="#ea580c" />
      <Text className="text-sm text-gray-500">{label}</Text>
    </View>
  );
}
