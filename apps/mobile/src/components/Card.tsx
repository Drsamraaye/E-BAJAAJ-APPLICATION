// Rounded white container used to group related content.
import { View, type ViewProps } from "react-native";

export function Card({ className = "", ...rest }: ViewProps & { className?: string }) {
  return <View className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm ${className}`} {...rest} />;
}
