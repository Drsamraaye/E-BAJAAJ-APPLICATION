// Passenger trip-complete screen: shows the fare and collects a 1-5 star rating.
import { useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { apiFetch } from "@/lib/api";
import { formatEtb } from "@bajaaj/shared";
import { useRidePolling } from "@/features/rides/useRidePolling";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

export default function CompletedTripScreen() {
  const { rideId } = useLocalSearchParams<{ rideId: string }>();
  const { ride } = useRidePolling(rideId ?? null, 10_000);
  const [stars, setStars] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function submitRating() {
    if (!rideId) return;
    setSubmitting(true);
    await apiFetch(`/api/rides/${rideId}/rating`, { method: "POST", body: JSON.stringify({ stars }) });
    setSubmitting(false);
    setDone(true);
  }

  return (
    <View className="flex-1 justify-center bg-white p-6">
      <Card className="items-center">
        <Text className="mb-1 text-lg font-semibold text-gray-900">Trip completed</Text>
        {ride && <Text className="mb-6 text-2xl font-bold text-brand-600">{formatEtb(ride.final_fare_santim ?? ride.fare_quote_santim)}</Text>}
        {!done ? (
          <>
            <Text className="mb-3 text-sm text-gray-500">Rate your driver</Text>
            <View className="mb-6 flex-row gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Text
                  key={n}
                  onPress={() => setStars(n)}
                  className={`text-3xl ${n <= stars ? "text-yellow-400" : "text-gray-300"}`}
                >
                  ★
                </Text>
              ))}
            </View>
            <Button label="Submit rating" onPress={submitRating} loading={submitting} />
          </>
        ) : (
          <Button label="Done" onPress={() => router.replace("/(passenger)/home")} />
        )}
      </Card>
    </View>
  );
}
