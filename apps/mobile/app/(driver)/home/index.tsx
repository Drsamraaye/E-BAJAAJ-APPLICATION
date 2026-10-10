import { useState } from "react";
import { Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { apiFetch, ApiError } from "@/lib/api";
import { useLocationTracking } from "@/features/location/useLocationTracking";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";

interface DriverState {
  driver_status: "OFFLINE" | "ONLINE" | "BUSY" | "SUSPENDED";
  approval_status: "PENDING" | "APPROVED" | "REJECTED";
}

/** The driver's main screen: go online/offline. set_driver_status() enforces
 *  approval + verified vehicle + active subscription server-side — this
 *  screen just surfaces whatever reason it gives back. */
export default function DriverHomeScreen() {
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blockReason, setBlockReason] = useState<string | null>(null);

  useLocationTracking(online);

  async function toggleOnline(value: boolean) {
    setBusy(true);
    setBlockReason(null);
    try {
      const { driver } = await apiFetch<{ driver: DriverState }>("/api/drivers/status", {
        method: "POST",
        body: JSON.stringify({ status: value ? "ONLINE" : "OFFLINE" }),
      });
      setOnline(driver.driver_status === "ONLINE");
    } catch (err) {
      setOnline(false);
      setBlockReason(err instanceof ApiError ? err.message : "Could not update status");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card className="mb-5 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-semibold text-gray-900">{online ? "You're online" : "You're offline"}</Text>
          <Text className="text-sm text-gray-500">{online ? "Waiting for ride requests" : "Go online to receive rides"}</Text>
        </View>
        <Switch value={online} onValueChange={toggleOnline} disabled={busy} trackColor={{ true: "#ea580c" }} />
      </Card>

      {blockReason && (
        <Card className="mb-5 border-yellow-300 bg-yellow-50">
          <Text className="text-sm font-medium text-yellow-800">{humanizeBlockReason(blockReason)}</Text>
          {blockReason.includes("Subscription") && (
            <Button
              label="Buy subscription"
              variant="outline"
              className="mt-3"
              onPress={() => router.push("/(driver)/vehicle")}
            />
          )}
        </Card>
      )}
    </View>
  );
}

function humanizeBlockReason(message: string): string {
  if (message.includes("not approved")) return "Your driver application is still under review.";
  if (message.includes("Vehicle not verified")) return "Your vehicle hasn't been verified by an admin yet.";
  if (message.includes("Subscription")) return "Your subscription is inactive. Purchase a plan to go online.";
  return message;
}
