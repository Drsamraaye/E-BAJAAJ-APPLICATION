// Passenger profile: shows name and phone, and a sign-out button.
import { Text, View } from "react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

export default function PassengerProfileScreen() {
  const profile = useAuthStore((s) => s.profile);

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card className="mb-5">
        <Text className="text-lg font-semibold text-gray-900">{profile?.full_name}</Text>
        <Text className="text-sm text-gray-500">{profile?.phone}</Text>
      </Card>
      <Button label="Sign out" variant="outline" onPress={() => supabase.auth.signOut()} />
    </View>
  );
}
