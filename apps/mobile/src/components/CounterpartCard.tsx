// Shows who the passenger is riding with (driver, vehicle, rating, call button) or who the driver is picking up.
import { Linking, Text, View } from "react-native";
import type { Counterpart } from "@/features/rides/useCounterpart";
import { Button } from "./Button";
import { Card } from "./Card";

export function CounterpartCard({ person, role }: { person: Counterpart; role: "driver" | "passenger" }) {
  const vehicle = [person.vehicle_color, person.vehicle_model].filter(Boolean).join(" ");
  return (
    <Card>
      <Text className="text-xs text-gray-400">{role === "driver" ? "Your driver" : "Your passenger"}</Text>
      <Text className="text-lg font-semibold text-gray-900">{person.full_name}</Text>
      {role === "driver" && (
        <Text className="mt-1 text-sm text-gray-600">
          {[person.plate_number, vehicle].filter(Boolean).join(" · ")}
        </Text>
      )}
      {role === "driver" && person.avg_rating !== null && (person.rating_count ?? 0) > 0 && (
        <Text className="text-sm text-gray-500">★ {person.avg_rating} ({person.rating_count} ratings)</Text>
      )}
      {person.phone && (
        <View className="mt-3">
          <Button label={`Call ${person.phone}`} variant="outline" onPress={() => Linking.openURL(`tel:${person.phone}`)} />
        </View>
      )}
    </Card>
  );
}
