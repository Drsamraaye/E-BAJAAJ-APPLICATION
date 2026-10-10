import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { passengerRegistrationSchema } from "@bajaaj/shared";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/Button";

export default function RegisterPassengerScreen() {
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const parsed = passengerRegistrationSchema.safeParse({ fullName });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter your name");
      return;
    }
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error: rpcError } = await supabase.rpc("register_passenger", {
      p_full_name: fullName,
      p_phone: user?.phone ? `+${user.phone}` : null,
    });
    setLoading(false);
    if (rpcError) setError(rpcError.message);
    // On success, useSession()'s profile reload (triggered by auth state) will
    // pick up the new row and the root layout will redirect automatically.
  }

  return (
    <View className="flex-1 justify-center bg-white p-6">
      <Text className="mb-6 text-2xl font-bold text-gray-900">Tell us your name</Text>
      <TextInput
        value={fullName}
        onChangeText={setFullName}
        className="mb-4 rounded-xl border border-gray-300 px-4 py-3.5 text-base"
        placeholder="Full name"
      />
      {error && <Text className="mb-4 text-sm text-red-600">{error}</Text>}
      <Button label="Continue" onPress={handleSubmit} loading={loading} />
    </View>
  );
}
