import { Text, View } from "react-native";
import { router } from "expo-router";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

/** Passenger home: the single most important screen in the app — "request a
 *  ride quickly" per the UX spec. A real build replaces this with a live map
 *  and a draggable pickup pin; this is the functional entry point. */
export default function PassengerHomeScreen() {
  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card className="mb-5 items-center py-10">
        <Text className="mb-1 text-lg font-semibold text-gray-900">Where are you going?</Text>
        <Text className="mb-6 text-center text-sm text-gray-500">
          Set your pickup and destination to see your fare before you ride.
        </Text>
        <Button label="Request a Bajaaj" onPress={() => router.push("/ride/request")} />
      </Card>
    </View>
  );
}
