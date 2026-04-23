import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { spacing } from "@/constants/theme";
import { loginStart } from "@/lib/api";

const BG = "#ffffff";
const TEXT = "#0a0a0a";
const MUTED = "#8e8e93";
const FIELD_BG = "#f5f5f7";
const FIELD_BORDER = "#ececec";
const PRIMARY = "#2a6bff";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async () => {
    setError(null);
    const trimmed = phone.replace(/\s+/g, "");
    if (trimmed.length < 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      const r = await loginStart(trimmed);
      setNormalizedPhone(r.phone);
      setStep("otp");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send OTP. Try again.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    if (!/^\d{4,8}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your SMS.");
      return;
    }
    setBusy(true);
    try {
      await signIn(normalizedPhone, code.trim());
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verification failed. Try again.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Image
              source={require("@/assets/images/logo-mark-v2.png")}
              style={styles.logo}
              resizeMode="contain"
            />

            <Text style={styles.tagline}>SCAN · DETECT · PROTECT</Text>

            <Text style={styles.title}>
              {step === "phone" ? "Get Started" : "Verify Number"}
            </Text>
            <Text style={styles.subtitle}>
              {step === "phone"
                ? "Enter your number to start protecting your device from scams"
                : `Enter the code we sent to ${normalizedPhone}`}
            </Text>
          </View>

          <View style={styles.form}>
            {error && (
              <View
                style={styles.errorBanner}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Feather name="alert-circle" size={16} color="#b00020" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
            {step === "phone" ? (
              <>
                <Text style={styles.label}>Phone Number</Text>
                <View style={styles.inputRow}>
                  <Feather name="phone" size={18} color={MUTED} style={styles.leftIcon} />
                  <Text style={styles.prefix}>+91</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="98765 43210"
                    placeholderTextColor={MUTED}
                    keyboardType="phone-pad"
                    autoFocus
                    maxLength={15}
                    style={styles.input}
                  />
                </View>

                <Pressable
                  onPress={sendOtp}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.cta,
                    { opacity: pressed || busy ? 0.85 : 1 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.ctaText}>Sign In</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.label}>Verification Code</Text>
                <View style={styles.inputRow}>
                  <Feather name="lock" size={18} color={MUTED} style={styles.leftIcon} />
                  <TextInput
                    value={code}
                    onChangeText={(t) => setCode(t.replace(/[^\d]/g, "").slice(0, 8))}
                    placeholder="6-digit code"
                    placeholderTextColor={MUTED}
                    keyboardType="number-pad"
                    autoFocus
                    maxLength={8}
                    style={[styles.input, { fontSize: 18, letterSpacing: 4 }]}
                  />
                </View>

                <Pressable
                  onPress={verify}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.cta,
                    { opacity: pressed || busy ? 0.85 : 1 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.ctaText}>Verify & Continue</Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    setStep("phone");
                    setCode("");
                    setError(null);
                  }}
                  style={styles.linkBtn}
                >
                  <Text style={styles.linkText}>Use a different number</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>

        <Text style={styles.legal}>
          By continuing you agree to receive a one-time verification SMS.
        </Text>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
  },
  header: { alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.xl },
  logo: { width: 88, height: 88, marginBottom: spacing.md },
  tagline: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 2.4,
    color: PRIMARY,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 30,
    color: TEXT,
    letterSpacing: -0.6,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: MUTED,
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  form: { width: "100%", maxWidth: 380, marginTop: spacing.md },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
  },
  errorText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13, color: "#b00020", lineHeight: 18 },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: TEXT,
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_BG,
    borderColor: FIELD_BORDER,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 54,
  },
  leftIcon: { marginRight: 10 },
  prefix: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: TEXT,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    color: TEXT,
    paddingVertical: 0,
  },
  cta: {
    marginTop: spacing.lg,
    backgroundColor: PRIMARY,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: "#ffffff",
    letterSpacing: -0.2,
  },
  linkBtn: { alignItems: "center", marginTop: spacing.lg },
  linkText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: MUTED,
  },
  legal: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: MUTED,
    textAlign: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    lineHeight: 16,
  },
});
