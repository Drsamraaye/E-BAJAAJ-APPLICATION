// Centered message shown when a list has no items.
import { Text, View } from "react-native";

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-1 p-8">
      <Text className="text-base font-semibold text-gray-700">{title}</Text>
      {subtitle && <Text className="text-center text-sm text-gray-400">{subtitle}</Text>}
    </View>
  );
}
