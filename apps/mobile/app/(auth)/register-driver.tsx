import { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { driverRegistrationSchema } from "@bajaaj/shared";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/Button";

export default function RegisterDriverScreen() {
  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const parsed = driverRegistrationSchema.safeParse({
      fullName, nationalIdNumber: nationalId, plateNumber: plate, vehicleModel: model, vehicleColor: color,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details");
      return;
    }
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error: rpcError } = await supabase.rpc("register_driver", {
      p_full_name: parsed.data.fullName,
      p_phone: user?.phone ? `+${user.phone}` : null,
      p_national_id: parsed.data.nationalIdNumber,
      p_plate_number: parsed.data.plateNumber,
      p_vehicle_model: parsed.data.vehicleModel ?? null,
      p_vehicle_color: parsed.data.vehicleColor ?? null,
    });
    setLoading(false);
    if (rpcError) setError(rpcError.message);
    // After this, the driver account exists but is PENDING approval and has
    // no active subscription yet — the (driver) home screen explains both.
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-6 pt-16">
      <Text className="mb-6 text-2xl font-bold text-gray-900">Driver registration</Text>
      {[
        { label: "Full name", value: fullName, set: setFullName },
        { label: "National ID number", value: nationalId, set: setNationalId },
        { label: "Plate number", value: plate, set: setPlate },
        { label: "Vehicle model (optional)", value: model, set: setModel },
        { label: "Vehicle color (optional)", value: color, set: setColor },
      ].map((f) => (
        <View key={f.label} className="mb-4">
          <Text className="mb-1 text-sm font-medium text-gray-700">{f.label}</Text>
          <TextInput
            value={f.value}
            onChangeText={f.set}
            className="rounded-xl border border-gray-300 px-4 py-3.5 text-base"
          />
        </View>
      ))}
      {error && <Text className="mb-4 text-sm text-red-600">{error}</Text>}
      <Button label="Submit for review" onPress={handleSubmit} loading={loading} />
      <Text className="mt-4 text-center text-xs text-gray-400">
        An admin will review your details before you can go online.
      </Text>
    </ScrollView>
  );
}
