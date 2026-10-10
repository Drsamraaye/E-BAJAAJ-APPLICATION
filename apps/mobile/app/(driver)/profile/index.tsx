// Driver profile: name, phone, and links to vehicle & subscription, history, settings, sign out.
import { Text, View } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

export default function DriverProfileScreen() {
  const profile = useAuthStore((s) => s.profile);

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card className="mb-5">
        <Text className="text-lg font-semibold text-gray-900">{profile?.full_name}</Text>
        <Text className="text-sm text-gray-500">{profile?.phone}</Text>
      </Card>
      <Button className="mb-3" label="Vehicle & subscription" variant="outline" onPress={() => router.push("/(driver)/vehicle")} />
      <Button className="mb-3" label="Ride history" variant="outline" onPress={() => router.push("/(driver)/history")} />
      <Button className="mb-3" label="Settings" variant="outline" onPress={() => router.push("/(driver)/settings")} />
      <Button label="Sign out" variant="outline" onPress={() => supabase.auth.signOut()} />
    </View>
  );
}
