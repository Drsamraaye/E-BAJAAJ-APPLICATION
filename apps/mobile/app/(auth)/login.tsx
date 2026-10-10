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
import { Ionicons, FontAwesome } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { signInWithOAuthProvider, getAuthRedirectUri } from "@/lib/auth-oauth";
import { phoneSchema } from "@bajaaj/shared";

type AuthMode = "signin" | "signup";
type InputType = "email" | "phone";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [inputType, setInputType] = useState<InputType>("email");

  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("+251");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function routeUserAfterAuth(userId: string) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) {
      router.replace("/(auth)/choose-role");
    } else if (profile.role === "PASSENGER") {
      router.replace("/(passenger)/home");
    } else if (profile.role === "DRIVER") {
      router.replace("/(driver)/home");
    }
  }

  const [resendingEmail, setResendingEmail] = useState(false);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  async function handleEmailAuth() {
    setError(null);
    setSuccessMessage(null);
    setUnconfirmedEmail(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Fadlan geli cinwaan email sax ah oo dhisan (tusaale: magac@gmail.com)");
      return;
    }

    if (!password || password.length < 6) {
      setError("Furaha sirta ah waa inuu ugu yaraan ka koobnaadaa 6 xaraf");
      return;
    }

    if (mode === "signup") {
      if (!fullName.trim()) {
        setError("Fadlan geli magacaaga oo buuxa (Enter full name)");
        return;
      }
      if (password !== confirmPassword) {
        setError("Furayaasha sirta ah isma leeka (Passwords do not match)");
        return;
      }

      setLoading(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      setLoading(false);

      if (signUpError) {
        if (
          signUpError.message.toLowerCase().includes("already registered") ||
          signUpError.message.toLowerCase().includes("user already exists")
        ) {
          setError("Email-kan hore ayaa loo diiwaangeliyay. Fadlan dooro 'Sign In' si aad u gasho.");
        } else {
          setError(signUpError.message);
        }
        return;
      }

      // Always go straight to choose-role quiz — works whether confirm email is on or off
      // If confirm email is OFF: data.session is available immediately
      // If confirm email is ON: user must confirm, but we still let them pick a role
      router.replace("/(auth)/choose-role");
      return;

    }

    // Sign in mode
    setLoading(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setLoading(false);

    if (signInError) {
      if (
        signInError.message.toLowerCase().includes("email not confirmed") ||
        signInError.message.toLowerCase().includes("not confirmed")
      ) {
        setUnconfirmedEmail(trimmedEmail);
        setError("Email-kaaga weli lama xaqiijin. Fadlan fur Gmail-kaaga si aad u xaqiijiso akoonkaaga.");
        return;
      }
      if (signInError.message.toLowerCase().includes("invalid login credentials")) {
        setError("Email-ka ama furaha sirta ah waa qalad. Fadlan hubi xogtaada.");
        return;
      }
      setError(signInError.message || "Email-ka ama furaha sirta ah waa qalad");
      return;
    }

    if (data.user) {
      await routeUserAfterAuth(data.user.id);
    }
  }

  async function handleResendConfirmation() {
    const targetEmail = unconfirmedEmail || email.trim();
    if (!targetEmail || !EMAIL_REGEX.test(targetEmail)) {
      Alert.alert("Khalad", "Fadlan email sax ah geli.");
      return;
    }

    setResendingEmail(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: targetEmail,
      options: {
        emailRedirectTo: "bajaaj://(auth)/choose-role",
      },
    });
    setResendingEmail(false);

    if (resendError) {
      Alert.alert("Khalad", resendError.message);
    } else {
      Alert.alert(
        "Email-kii dib baa loo diray! ✉️",
        `Xiriiriye cusub oo xaqiijin ah ayaa loo diray ${targetEmail}.`
      );
    }
  }

  async function handlePhoneOtp() {
    setError(null);
    const parsed = phoneSchema.safeParse(phone.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Fadlan geli nambar sax ah");
      return;
    }
    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    router.push({ pathname: "/(auth)/otp", params: { phone: phone.trim() } });
  }

  async function handleOAuth(provider: "google" | "facebook" | "apple") {
    try {
      setError(null);
      setSocialLoading(provider);
      // Opens the browser. When the user logs in, the OS intercepts the deep-link
      // redirect and the Linking listener in _layout.tsx handles routing to choose-role.
      await signInWithOAuthProvider(provider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Galitaanka baraha bulshada wuu fashilmay";
      if (
        msg.toLowerCase().includes("provider is not enabled") ||
        msg.toLowerCase().includes("validation_failed")
      ) {
        Alert.alert(
          `${provider.toUpperCase()} Weli Lama Shidin ⚙️`,
          `Adeegga ${provider} weli lagama hawlgelin mashruucaaga Supabase Dashboard.\n\nSida loo shido:\n1. Gal Supabase Dashboard\n2. Dooro 'Authentication' -> 'Providers'\n3. Dooro '${provider}' oo 'Enable' ka dhig.`,
          [{ text: "Fahmay (OK)" }]
        );
      } else if (
        msg.toLowerCase().includes("invalid app id") ||
        msg.toLowerCase().includes("app id")
      ) {
        Alert.alert(
          "Facebook App ID Waa Qalad ⚙️",
          "Facebook wuxuu u baahan yahay App ID sax ah oo laga soo qaatay Meta Developers (developers.facebook.com).\n\nFadlan ku gal Google ama Email inta aad ka samaysanayso Meta App ID.",
          [{ text: "OK" }]
        );
      } else {
        setError(msg);
      }
    } finally {
      setSocialLoading(null);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim() || !email.includes("@")) {
      Alert.alert("Forgot Password", "Fadlan email-kaaga geli si laguugu soo diro xiriiriyaha dib-u-dejinta.");
      return;
    }
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
    setLoading(false);
    if (resetError) {
      Alert.alert("Khalad", resetError.message);
    } else {
      Alert.alert("Hubi Email-kaaga", "Waxaan email-kaaga kuugu soo dirnay faahfaahinta dib-u-dejinta furaha.");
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
          {/* Header Bar: Badge & Close Button */}
          <View style={styles.headerBar}>
            <View style={styles.avatarBox}>
              <Ionicons name="person-outline" size={24} color="#164E40" />
            </View>

            <TouchableOpacity
              onPress={() => (router.canGoBack() ? router.back() : null)}
              style={styles.closeBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close" size={22} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* Heading */}
          <View style={styles.headingSection}>
            <Text style={styles.mainTitle}>
              {mode === "signin" ? "Welcome to Bajaaj" : "Create your account"}
            </Text>
            <Text style={styles.subTitle}>
              {mode === "signin"
                ? "Sign in to book rides, drive, or manage your trips"
                : "Create an account to start riding or driving today"}
            </Text>
          </View>

          {/* Mode Switcher Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              onPress={() => {
                setMode("signin");
                setError(null);
                setUnconfirmedEmail(null);
              }}
              style={[styles.tabBtn, mode === "signin" && styles.tabBtnActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabLabel, mode === "signin" && styles.tabLabelActive]}>
                Sign In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setMode("signup");
                setError(null);
                setUnconfirmedEmail(null);
              }}
              style={[styles.tabBtn, mode === "signup" && styles.tabBtnActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabLabel, mode === "signup" && styles.tabLabelActive]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {/* Switch Phone / Email Link */}
          <View style={styles.methodToggleRow}>
            <TouchableOpacity
              onPress={() => {
                setInputType(inputType === "email" ? "phone" : "email");
                setError(null);
                setUnconfirmedEmail(null);
              }}
              style={styles.methodToggleBtn}
              activeOpacity={0.7}
            >
              <Ionicons
                name={inputType === "email" ? "call-outline" : "mail-outline"}
                size={15}
                color="#164E40"
              />
              <Text style={styles.methodToggleText}>
                {inputType === "email" ? "Use phone number" : "Use email"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Success Banner */}
          {successMessage ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={18} color="#059669" />
              <Text style={styles.successMessageText}>{successMessage}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          {inputType === "email" ? (
            <View style={styles.fieldsWrapper}>
              {/* Full Name (Sign Up only) */}
              {mode === "signup" ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Full name <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="e.g. Axmed Cali"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                    style={styles.textInput}
                  />
                </View>
              ) : null}

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Email <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="alexsmith.mobbin+1@gmail.com"
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                />
              </View>

              {/* Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Password <Text style={styles.asterisk}>*</Text>
                </Text>
                <View style={styles.passwordFieldRow}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    placeholder="Enter password"
                    placeholderTextColor="#9CA3AF"
                    style={styles.passwordTextInput}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm Password (Sign Up only) */}
              {mode === "signup" ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Confirm password <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <View style={styles.passwordFieldRow}>
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      placeholder="Repeat password"
                      placeholderTextColor="#9CA3AF"
                      style={styles.passwordTextInput}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={styles.eyeBtn}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons
                        name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color="#6B7280"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}

              {/* Forgot password */}
              {mode === "signin" ? (
                <TouchableOpacity
                  onPress={handleForgotPassword}
                  style={styles.forgotBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.forgotText}>Forgot your password?</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            /* Phone Number Mode */
            <View style={styles.fieldsWrapper}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Phone number <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="+251912345678"
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                />
                <Text style={styles.noteText}>
                  Waxaan SMS kuugu soo diri doonaa koodhka 6-da god ah.
                </Text>
              </View>
            </View>
          )}

          {/* Error Message & Resend Banner */}
          {error ? (
            <View style={styles.errorBoxWrapper}>
              <Text style={styles.errorMessageText}>{error}</Text>
              {unconfirmedEmail ? (
                <TouchableOpacity
                  onPress={handleResendConfirmation}
                  disabled={resendingEmail}
                  style={styles.resendEmailBtn}
                  activeOpacity={0.7}
                >
                  {resendingEmail ? (
                    <ActivityIndicator size="small" color="#164E40" style={{ marginRight: 6 }} />
                  ) : (
                    <Ionicons name="mail-outline" size={16} color="#164E40" style={{ marginRight: 6 }} />
                  )}
                  <Text style={styles.resendEmailBtnText}>
                    {resendingEmail ? "Waa la dirayaa..." : "Dib u dir Email-ka Xaqiijinta"}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {/* Primary Continue Button */}
          <TouchableOpacity
            onPress={inputType === "email" ? handleEmailAuth : handlePhoneOtp}
            disabled={loading}
            style={[styles.mainActionBtn, loading && { opacity: 0.7 }]}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" style={{ marginRight: 8 }} />
            ) : null}
            <Text style={styles.mainActionBtnText}>
              {mode === "signin"
                ? inputType === "email"
                  ? "Continue"
                  : "Send code"
                : "Create Account"}
            </Text>
          </TouchableOpacity>

          {/* Divider with "or" */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerStroke} />
            <Text style={styles.dividerLabel}>or</Text>
            <View style={styles.dividerStroke} />
          </View>

          {/* Social Auth Buttons */}
          <View style={styles.socialButtonsList}>
            {/* Facebook */}
            <TouchableOpacity
              onPress={() => handleOAuth("facebook")}
              disabled={socialLoading !== null}
              style={styles.socialActionButton}
              activeOpacity={0.8}
            >
              <View style={styles.socialIconHolder}>
                <FontAwesome name="facebook-square" size={22} color="#1877F2" />
              </View>
              {socialLoading === "facebook" ? (
                <ActivityIndicator size="small" color="#1877F2" />
              ) : (
                <Text style={styles.socialActionButtonText}>Continue with Facebook</Text>
              )}
            </TouchableOpacity>

            {/* Google */}
            <TouchableOpacity
              onPress={() => handleOAuth("google")}
              disabled={socialLoading !== null}
              style={styles.socialActionButton}
              activeOpacity={0.8}
            >
              <View style={styles.socialIconHolder}>
                <FontAwesome name="google" size={20} color="#EA4335" />
              </View>
              {socialLoading === "google" ? (
                <ActivityIndicator size="small" color="#EA4335" />
              ) : (
                <Text style={styles.socialActionButtonText}>Continue with Google</Text>
              )}
            </TouchableOpacity>

            {/* Apple */}
            <TouchableOpacity
              onPress={() => handleOAuth("apple")}
              disabled={socialLoading !== null}
              style={styles.socialActionButton}
              activeOpacity={0.8}
            >
              <View style={styles.socialIconHolder}>
                <Ionicons name="logo-apple" size={22} color="#000000" />
              </View>
              {socialLoading === "apple" ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <Text style={styles.socialActionButtonText}>Continue with Apple</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Switch Prompt */}
          <View style={styles.switchPromptBox}>
            <TouchableOpacity
              onPress={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.switchPromptText}>
                {mode === "signin" ? (
                  <>
                    Don&apos;t have an account?{" "}
                    <Text style={styles.switchPromptBold}>Sign up</Text>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Text style={styles.switchPromptBold}>Sign in</Text>
                  </>
                )}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer Settings Row */}
          <View style={styles.footerSettingsBar}>
            <TouchableOpacity
              onPress={() => router.push("/(passenger)/settings")}
              activeOpacity={0.7}
            >
              <Text style={styles.footerSettingsLabel}>Settings</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(passenger)/settings")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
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
    marginBottom: 20,
    width: "100%",
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#E8F5E9",
    borderWidth: 1,
    borderColor: "#C8E6C9",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  headingSection: {
    marginBottom: 18,
    width: "100%",
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.5,
  },
  subTitle: {
    marginTop: 4,
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    width: "100%",
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  tabBtnActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  tabLabelActive: {
    fontWeight: "700",
    color: "#111827",
  },
  methodToggleRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 12,
    width: "100%",
  },
  methodToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  methodToggleText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#164E40",
  },
  successBox: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  successMessageText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#065F46",
    flex: 1,
    fontWeight: "500",
  },
  fieldsWrapper: {
    width: "100%",
  },
  inputGroup: {
    marginBottom: 14,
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
  passwordFieldRow: {
    height: 52,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  passwordTextInput: {
    flex: 1,
    height: 50,
    fontSize: 15,
    color: "#111827",
  },
  eyeBtn: {
    paddingLeft: 10,
    paddingVertical: 10,
  },
  forgotBtn: {
    marginTop: 2,
    marginBottom: 6,
    alignSelf: "flex-start",
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    textDecorationLine: "underline",
  },
  noteText: {
    marginTop: 6,
    fontSize: 12,
    color: "#9CA3AF",
  },
  errorBoxWrapper: {
    marginTop: 6,
    marginBottom: 8,
    width: "100%",
  },
  errorMessageText: {
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "600",
    lineHeight: 18,
  },
  resendEmailBtn: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#E8F5E9",
    borderWidth: 1,
    borderColor: "#C8E6C9",
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  resendEmailBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#164E40",
  },
  mainActionBtn: {
    marginTop: 18,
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
  mainActionBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
    width: "100%",
  },
  dividerStroke: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  dividerLabel: {
    marginHorizontal: 14,
    fontSize: 13,
    fontWeight: "500",
    color: "#9CA3AF",
  },
  socialButtonsList: {
    width: "100%",
  },
  socialActionButton: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    width: "100%",
    position: "relative",
  },
  socialIconHolder: {
    position: "absolute",
    left: 18,
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  socialActionButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
    textAlign: "center",
  },
  switchPromptBox: {
    marginTop: 22,
    marginBottom: 12,
    alignItems: "center",
    width: "100%",
  },
  switchPromptText: {
    fontSize: 14,
    color: "#4B5563",
  },
  switchPromptBold: {
    fontWeight: "700",
    color: "#164E40",
  },
  footerSettingsBar: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  footerSettingsLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
});
