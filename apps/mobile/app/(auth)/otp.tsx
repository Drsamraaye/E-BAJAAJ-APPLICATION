import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { otpSchema } from "@bajaaj/shared";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/Button";

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    const parsed = otpSchema.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid code");
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
    setLoading(false);
    if (verifyError || !data.user) {
      setError("That code didn't work. Please try again.");
      return;
    }
    // If this is a first-time sign-in, profiles has no row yet: send them to
    // pick passenger/driver registration. useSession() will redirect once a
    // profile exists, so this check only governs brand-new accounts.
    const { data: profile } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
    if (!profile) {
      router.replace("/(auth)/choose-role");
    }
  }

  return (
    <View className="flex-1 justify-center bg-white p-6">
      <Text className="mb-2 text-2xl font-bold text-gray-900">Enter the code</Text>
      <Text className="mb-8 text-base text-gray-500">We sent a 6-digit code to {phone}</Text>
      <TextInput
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={6}
        className="mb-4 rounded-xl border border-gray-300 px-4 py-3.5 text-center text-2xl tracking-widest"
        placeholder="------"
      />
      {error && <Text className="mb-4 text-sm text-red-600">{error}</Text>}
      <Button label="Verify" onPress={handleVerify} loading={loading} />
    </View>
  );
}
