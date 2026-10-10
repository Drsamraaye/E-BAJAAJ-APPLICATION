import { useState } from "react";
import { Text, View } from "react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth-store";
import { Card } from "./Card";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "so", label: "Soomaali" },
  { code: "am", label: "አማርኛ" },
] as const;

/** Shared settings body for passenger and driver: preferred language, saved to
 *  profiles.preferred_language (the only profile column besides full_name that
 *  clients are allowed to update; see migration 12). UI translations are not
 *  wired yet, so this stores the preference for when i18n is added. */
export function LanguageSettings() {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const [error, setError] = useState<string | null>(null);

  async function choose(code: "en" | "so" | "am") {
    if (!profile) return;
    setError(null);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ preferred_language: code })
      .eq("id", profile.id);
    if (updateError) setError("Could not save your language. Please try again.");
    else setProfile({ ...profile, preferred_language: code });
  }

  return (
    <View className="flex-1 bg-gray-50 p-5">
      <Card>
        <Text className="mb-3 text-base font-semibold text-gray-900">Language</Text>
        {LANGUAGES.map((l) => (
          <Text
            key={l.code}
            onPress={() => choose(l.code)}
            className={`mb-2 rounded-xl border px-4 py-3 text-base ${
              profile?.preferred_language === l.code
                ? "border-brand-600 bg-brand-50 text-brand-700"
                : "border-gray-200 text-gray-700"
            }`}
          >
            {l.label}
          </Text>
        ))}
        {error && <Text className="mt-2 text-sm text-red-600">{error}</Text>}
      </Card>
    </View>
  );
}
