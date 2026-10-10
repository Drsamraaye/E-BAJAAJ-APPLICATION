// Centered error message with an optional retry button.
import { Text, View } from "react-native";
import { Button } from "./Button";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-8">
      <Text className="text-center text-sm text-red-600">{message}</Text>
      {onRetry && <Button label="Try again" variant="outline" onPress={onRetry} />}
    </View>
  );
}
