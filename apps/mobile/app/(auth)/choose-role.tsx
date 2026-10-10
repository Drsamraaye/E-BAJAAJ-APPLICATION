import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth-store";

type RoleChoice = "PASSENGER" | "DRIVER";

export default function ChooseRoleScreen() {
  const insets = useSafeAreaInsets();
  const setProfile = useAuthStore((s) => s.setProfile);

  // Quiz Steps: 1 = Choose Role, 2 = Role-specific Questions
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<RoleChoice>("PASSENGER");

  // Passenger form
  const [passengerName, setPassengerName] = useState("");
  const [passengerPhone, setPassengerPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState<"so" | "en">("so");

  // Driver form
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("TVS King");
  const [vehicleColor, setVehicleColor] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Move to Step 2
  function handleSelectRoleAndContinue(role: RoleChoice) {
    setSelectedRole(role);
    setError(null);
    setStep(2);
  }

  // Step 2: Submit Quiz and route to Dashboard
  async function handleSubmitQuiz() {
    setError(null);
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        Alert.alert(
          "Fadlan Gal Akoonkaaga",
          "Weli kuma jirtid akoon firfircoon. Fadlan soo gal ka hor inta aadan su'aalaha dhammaystirin.",
          [{ text: "Gal (Login)", onPress: () => router.replace("/(auth)/login") }]
        );
        return;
      }

      if (selectedRole === "PASSENGER") {
        const name = passengerName.trim() || user.user_metadata?.full_name || "Rakaab";
        const phone = passengerPhone.trim() || (user.phone ? `+${user.phone}` : null);

        const { data: profile, error: rpcError } = await supabase.rpc("register_passenger", {
          p_full_name: name,
          p_phone: phone,
        });

        if (rpcError) throw rpcError;

        if (profile) {
          setProfile(profile);
        }

        setLoading(false);
        Alert.alert("Ku Soo Dhawoow! 🎉", "Akoonkaaga Rakaabka waa diyaar.", [
          { text: "Gal Dashboard-ka", onPress: () => router.replace("/(passenger)/home") },
        ]);
        return;
      }

      // DRIVER REGISTRATION
      const name = driverName.trim() || user.user_metadata?.full_name;
      if (!name) {
        setError("Fadlan geli magacaaga oo buuxa");
        setLoading(false);
        return;
      }
      if (!nationalId.trim()) {
        setError("Fadlan geli lambarka aqoonsiga (National ID)");
        setLoading(false);
        return;
      }
      if (!plateNumber.trim()) {
        setError("Fadlan geli taargada Bajaaj-ka (Plate number)");
        setLoading(false);
        return;
      }

      const phone = driverPhone.trim() || (user.phone ? `+${user.phone}` : null);

      const { data: profile, error: driverRpcError } = await supabase.rpc("register_driver", {
        p_full_name: name,
        p_phone: phone,
        p_national_id: nationalId.trim(),
        p_plate_number: plateNumber.trim().toUpperCase(),
        p_vehicle_model: vehicleModel.trim() || null,
        p_vehicle_color: vehicleColor.trim() || null,
      });

      if (driverRpcError) throw driverRpcError;

      if (profile) {
        setProfile(profile);
      }

      setLoading(false);
      Alert.alert(
        "Diiwaangelintu Waa Guul! 🛺",
        "Akoonkaaga darawalka waa la gudbiyay. Maamulka ayaa dib u eegi doona ka hor inta aadan online noqon.",
        [{ text: "Gal Dashboard-ka", onPress: () => router.replace("/(driver)/home") }]
      );
    } catch (err: unknown) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : "Diiwaangelintu way fashilantay";
      setError(msg);
    }
  }

  const topInset = Math.max(insets.top, 36) + 10;
  const bottomInset = Math.max(insets.bottom, 16);

  return (
    <View style={styles.rootContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topInset, paddingBottom: bottomInset + 30 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {/* Header Bar */}
          <View style={styles.headerBar}>
            {step === 2 ? (
              <TouchableOpacity
                onPress={() => setStep(1)}
                style={styles.backBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={20} color="#111827" />
              </TouchableOpacity>
            ) : (
              <View style={styles.logoBadge}>
                <Ionicons name="sparkles" size={20} color="#164E40" />
              </View>
            )}

            {/* Progress indicator */}
            <View style={styles.progressPill}>
              <Text style={styles.progressPillText}>
                Tallaabada {step} ee 2
              </Text>
            </View>
          </View>

          {/* Step 1: Role Selection Quiz */}
          {step === 1 ? (
            <View style={styles.stepContent}>
              <View style={styles.titleSection}>
                <Text style={styles.mainTitle}>Sideed u isticmaalaysaa Bajaaj?</Text>
                <Text style={styles.subTitle}>
                  Dooro doorkaaga si laguu geeyo shaashadda iyo adeegga kugu habboon.
                </Text>
              </View>

              {/* Quiz Cards */}
              <View style={styles.cardsList}>
                {/* Option 1: Passenger */}
                <TouchableOpacity
                  onPress={() => setSelectedRole("PASSENGER")}
                  style={[
                    styles.roleCard,
                    selectedRole === "PASSENGER" && styles.roleCardSelected,
                  ]}
                  activeOpacity={0.85}
                >
                  <View style={styles.roleCardHeader}>
                    <View
                      style={[
                        styles.roleIconHolder,
                        selectedRole === "PASSENGER" && styles.roleIconHolderActive,
                      ]}
                    >
                      <Ionicons
                        name="person"
                        size={26}
                        color={selectedRole === "PASSENGER" ? "#164E40" : "#4B5563"}
                      />
                    </View>
                    <View
                      style={[
                        styles.radioCircle,
                        selectedRole === "PASSENGER" && styles.radioCircleActive,
                      ]}
                    >
                      {selectedRole === "PASSENGER" ? (
                        <View style={styles.radioInnerDot} />
                      ) : null}
                    </View>
                  </View>

                  <Text style={styles.roleCardTitle}>Rakaab (Passenger)</Text>
                  <Text style={styles.roleCardDesc}>
                    Waxaan rabaa inaan dalbado Bajaaj, helo qiimo jaban, oo si nabad ah ku gaadho meesha aan rabo.
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.featureBadge}>
                      <Text style={styles.featureBadgeText}>Dalbasho degdeg ah</Text>
                    </View>
                    <View style={styles.featureBadge}>
                      <Text style={styles.featureBadgeText}>Qiimo cad</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Option 2: Driver */}
                <TouchableOpacity
                  onPress={() => setSelectedRole("DRIVER")}
                  style={[
                    styles.roleCard,
                    selectedRole === "DRIVER" && styles.roleCardSelected,
                  ]}
                  activeOpacity={0.85}
                >
                  <View style={styles.roleCardHeader}>
                    <View
                      style={[
                        styles.roleIconHolder,
                        selectedRole === "DRIVER" && styles.roleIconHolderActive,
                      ]}
                    >
                      <FontAwesome5
                        name="taxi"
                        size={22}
                        color={selectedRole === "DRIVER" ? "#164E40" : "#4B5563"}
                      />
                    </View>
                    <View
                      style={[
                        styles.radioCircle,
                        selectedRole === "DRIVER" && styles.radioCircleActive,
                      ]}
                    >
                      {selectedRole === "DRIVER" ? (
                        <View style={styles.radioInnerDot} />
                      ) : null}
                    </View>
                  </View>

                  <Text style={styles.roleCardTitle}>Darawal (Driver)</Text>
                  <Text style={styles.roleCardDesc}>
                    Waxaan wadaa Bajaaj oo waxaan rabaa inaan qaado rakaab, shaqeysto maalin kasta, oo dakhli fiican sameeyo.
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.featureBadge}>
                      <Text style={styles.featureBadgeText}>Dakhli sare</Text>
                    </View>
                    <View style={styles.featureBadge}>
                      <Text style={styles.featureBadgeText}>Qidmad jaban</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Continue to Step 2 Button */}
              <TouchableOpacity
                onPress={() => handleSelectRoleAndContinue(selectedRole)}
                style={styles.primaryActionBtn}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryActionBtnText}>
                  Sii wad (Tallaabada Xigta) ➔
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Step 2: Questions based on Selected Role */
            <View style={styles.stepContent}>
              <View style={styles.titleSection}>
                <Text style={styles.mainTitle}>
                  {selectedRole === "PASSENGER"
                    ? "Faahfaahinta Rakaabka"
                    : "Faahfaahinta Darawalka"}
                </Text>
                <Text style={styles.subTitle}>
                  {selectedRole === "PASSENGER"
                    ? "Geli magacaaga si wadayaashu kuu aqoonsadaan marka aad dalbato."
                    : "Geli xogta gaadhigaaga iyo aqoonsigaaga si laguu ansixiyo."}
                </Text>
              </View>

              {/* Form questions */}
              {selectedRole === "PASSENGER" ? (
                /* Passenger Questions */
                <View style={styles.formGroup}>
                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>
                      Magacaaga oo buuxa <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <TextInput
                      value={passengerName}
                      onChangeText={setPassengerName}
                      placeholder="e.g. Axmed Maxamed"
                      placeholderTextColor="#9CA3AF"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>Nambarka Taleefanka (Optional)</Text>
                    <TextInput
                      value={passengerPhone}
                      onChangeText={setPassengerPhone}
                      placeholder="+251912345678 ama +252..."
                      placeholderTextColor="#9CA3AF"
                      keyboardType="phone-pad"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>Luuqadda aad doorbidayso</Text>
                    <View style={styles.langPillsRow}>
                      <TouchableOpacity
                        onPress={() => setPreferredLang("so")}
                        style={[
                          styles.langPill,
                          preferredLang === "so" && styles.langPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.langPillText,
                            preferredLang === "so" && styles.langPillTextActive,
                          ]}
                        >
                          Soomaali 🇸🇴
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => setPreferredLang("en")}
                        style={[
                          styles.langPill,
                          preferredLang === "en" && styles.langPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.langPillText,
                            preferredLang === "en" && styles.langPillTextActive,
                          ]}
                        >
                          English 🇬🇧
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ) : (
                /* Driver Questions */
                <View style={styles.formGroup}>
                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>
                      Magacaaga oo buuxa <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <TextInput
                      value={driverName}
                      onChangeText={setDriverName}
                      placeholder="e.g. Jaamac Cali"
                      placeholderTextColor="#9CA3AF"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>
                      Nambarka Kaarka Aqoonsiga (National ID) <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <TextInput
                      value={nationalId}
                      onChangeText={setNationalId}
                      placeholder="e.g. ID-982341"
                      placeholderTextColor="#9CA3AF"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>
                      Taargada Bajaaj-ka (Plate number) <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <TextInput
                      value={plateNumber}
                      onChangeText={setPlateNumber}
                      placeholder="e.g. AA 12345"
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="characters"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>Nooca Bajaaj-ka (Vehicle Model)</Text>
                    <TextInput
                      value={vehicleModel}
                      onChangeText={setVehicleModel}
                      placeholder="e.g. TVS King / Bajaj RE"
                      placeholderTextColor="#9CA3AF"
                      style={styles.textInput}
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>Midabka Bajaaj-ka (Color)</Text>
                    <TextInput
                      value={vehicleColor}
                      onChangeText={setVehicleColor}
                      placeholder="e.g. Buluug (Blue) ama Cagaar"
                      placeholderTextColor="#9CA3AF"
                      style={styles.textInput}
                    />
                  </View>
                </View>
              )}

              {/* Error Message */}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* Submit Button */}
              <TouchableOpacity
                onPress={handleSubmitQuiz}
                disabled={loading}
                style={[styles.primaryActionBtn, loading && { opacity: 0.7 }]}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" style={{ marginRight: 8 }} />
                ) : null}
                <Text style={styles.primaryActionBtnText}>
                  {selectedRole === "PASSENGER"
                    ? "Dhammee & Gal Dashboard-ka Rakaabka ➔"
                    : "Gudbi & Gal Dashboard-ka Darawalka ➔"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
    width: "100%",
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#E8F5E9",
    borderWidth: 1,
    borderColor: "#C8E6C9",
    alignItems: "center",
    justifyContent: "center",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  progressPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
  },
  progressPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4B5563",
  },
  stepContent: {
    width: "100%",
  },
  titleSection: {
    marginBottom: 24,
    width: "100%",
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.4,
  },
  subTitle: {
    marginTop: 6,
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 21,
  },
  cardsList: {
    gap: 16,
    marginBottom: 26,
    width: "100%",
  },
  roleCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  roleCardSelected: {
    borderColor: "#164E40",
    backgroundColor: "#F4FBF7",
    shadowColor: "#164E40",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  roleCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  roleIconHolder: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  roleIconHolderActive: {
    backgroundColor: "#E8F5E9",
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleActive: {
    borderColor: "#164E40",
  },
  radioInnerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#164E40",
  },
  roleCardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
  },
  roleCardDesc: {
    fontSize: 13,
    color: "#4B5563",
    lineHeight: 19,
    marginBottom: 14,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
  },
  featureBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
  },
  featureBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#374151",
  },
  primaryActionBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#164E40",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    width: "100%",
    shadowColor: "#164E40",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryActionBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  formGroup: {
    gap: 14,
    marginBottom: 20,
    width: "100%",
  },
  inputBox: {
    width: "100%",
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginLeft: 2,
  },
  asterisk: {
    color: "#EF4444",
  },
  textInput: {
    height: 52,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    width: "100%",
  },
  langPillsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  langPill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  langPillActive: {
    borderColor: "#164E40",
    backgroundColor: "#E8F5E9",
  },
  langPillText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
  },
  langPillTextActive: {
    color: "#164E40",
    fontWeight: "700",
  },
  errorText: {
    marginBottom: 14,
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "600",
    width: "100%",
  },
});
