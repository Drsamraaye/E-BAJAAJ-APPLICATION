import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { submitSubscriptionPaymentSchema } from "@bajaaj/shared";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

const PLANS = [
  { code: "DAILY" as const, label: "Daily — 100 ETB" },
  { code: "MONTHLY" as const, label: "Monthly — 3,000 ETB" },
];

/** Manual subscription purchase flow: driver pays via mobile money outside
 *  the app, then submits the transaction reference here for admin review.
 *  No payment gateway is integrated in the MVP (see docs/payments.md). */
export default function VehicleAndSubscriptionScreen() {
  const [plan, setPlan] = useState<"DAILY" | "MONTHLY">("DAILY");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const parsed = submitSubscriptionPaymentSchema.safeParse({ planCode: plan, referenceNumber: reference });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/drivers/subscription", { method: "POST", body: JSON.stringify(parsed.data) });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit payment");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <View className="flex-1 justify-center bg-white p-6">
        <Card className="items-center">
          <Text className="mb-2 text-lg font-semibold text-gray-900">Payment submitted</Text>
          <Text className="text-center text-sm text-gray-500">
            An admin will verify your payment shortly. You'll be able to go online once it's approved.
          </Text>
        </Card>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white p-6">
      <Text className="mb-4 text-lg font-semibold text-gray-900">Subscription</Text>
      <View className="mb-5 flex-row gap-3">
        {PLANS.map((p) => (
          <Text
            key={p.code}
            onPress={() => setPlan(p.code)}
            className={`flex-1 rounded-xl border px-3 py-3 text-center text-sm font-medium ${
              plan === p.code ? "border-brand-600 bg-brand-50 text-brand-700" : "border-gray-300 text-gray-600"
            }`}
          >
            {p.label}
          </Text>
        ))}
      </View>
      <Text className="mb-1 text-sm font-medium text-gray-700">Transaction reference number</Text>
      <TextInput
        value={reference}
        onChangeText={setReference}
        placeholder="e.g. TXN123456"
        className="mb-4 rounded-xl border border-gray-300 px-4 py-3.5 text-base"
      />
      {error && <Text className="mb-4 text-sm text-red-600">{error}</Text>}
      <Button label="Submit for review" onPress={handleSubmit} loading={loading} />
    </View>
  );
}
