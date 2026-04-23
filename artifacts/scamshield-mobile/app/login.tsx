import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useAuth } from "@/contexts/AuthContext";
import { spacing, type } from "@/constants/theme";
import { useColors } from "@/hooks/useColors";
import { loginStart } from "@/lib/api";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [normalizedPhone, setNormalizedPhone] = useState("");

  const sendOtp = async () => {
    const trimmed = phone.replace(/\s+/g, "");
    if (trimmed.length < 10) {
      Alert.alert("Invalid number", "Enter a valid mobile number with country code.");
      return;
    }
    setBusy(true);
    try {
      const r = await loginStart(trimmed);
      setNormalizedPhone(r.phone);
      setStep("otp");
    } catch (err) {
      Alert.alert("Could not send OTP", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!/^\d{4,8}$/.test(code.trim())) {
      Alert.alert("Invalid code", "Enter the 6-digit code from your SMS.");
      return;
    }
    setBusy(true);
    try {
      await signIn(normalizedPhone, code.trim());
    } catch (err) {
      Alert.alert("Verification failed", err instanceof Error ? err.message : "Wrong or expired code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Background>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={[styles.container, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={[styles.logo, { backgroundColor: colors.card }]}>
            <Feather name="shield" size={36} color={colors.foreground} />
          </View>
          <Text style={[type.largeTitle, { color: colors.foreground, textAlign: "center", marginTop: spacing.lg }]}>Satark AI</Text>
          <Text style={[styles.tag, { color: colors.mutedForeground }]}>
            Detect Indian scams across SMS, calls, UPI & email
          </Text>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {step === "phone" ? (
              <>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Mobile number</Text>
                <View style={[styles.inputRow, { borderColor: colors.separator }]}>
                  <Text style={[styles.prefix, { color: colors.foreground }]}>+91</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="10-digit mobile number"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="phone-pad"
                    autoFocus
                    maxLength={15}
                    style={[styles.input, { color: colors.foreground }]}
                  />
                </View>
                <Text style={[styles.helper, { color: colors.mutedForeground }]}>
                  We&apos;ll text you a 6-digit code. For non-Indian numbers, enter with + and country code.
                </Text>
                <Pressable
                  onPress={sendOtp}
                  disabled={busy}
                  style={({ pressed }) => [styles.cta, { backgroundColor: colors.foreground, opacity: pressed || busy ? 0.85 : 1 }]}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <Text style={[styles.ctaText, { color: colors.background }]}>Send code</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Enter the 6-digit code</Text>
                <Text style={[styles.sentTo, { color: colors.foreground }]}>{normalizedPhone}</Text>
                <View style={[styles.inputRow, { borderColor: colors.separator }]}>
                  <TextInput
                    value={code}
                    onChangeText={(t) => setCode(t.replace(/[^\d]/g, "").slice(0, 8))}
                    placeholder="123456"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="number-pad"
                    autoFocus
                    maxLength={8}
                    style={[styles.input, { color: colors.foreground, fontSize: 22, letterSpacing: 6, textAlign: "center" }]}
                  />
                </View>
                <Pressable
                  onPress={verify}
                  disabled={busy}
                  style={({ pressed }) => [styles.cta, { backgroundColor: colors.foreground, opacity: pressed || busy ? 0.85 : 1 }]}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <Text style={[styles.ctaText, { color: colors.background }]}>Verify & continue</Text>
                  )}
                </Pressable>
                <Pressable onPress={() => { setStep("phone"); setCode(""); }} style={styles.link}>
                  <Text style={[styles.linkText, { color: colors.mutedForeground }]}>Use a different number</Text>
                </Pressable>
              </>
            )}
          </View>

          <Text style={[styles.legal, { color: colors.mutedForeground }]}>
            By continuing you agree to receive a one-time verification SMS. Standard rates may apply.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Background>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl },
  logo: { width: 72, height: 72, borderRadius: 22, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  tag: { fontFamily: "Inter_500Medium", fontSize: 14, textAlign: "center", marginTop: 6, marginBottom: spacing.xl, paddingHorizontal: 24 },
  card: { borderRadius: 18, padding: spacing.lg, marginTop: spacing.lg },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 12, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: spacing.sm },
  sentTo: { fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: spacing.md, letterSpacing: -0.3 },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.OS === "ios" ? 14 : 6 },
  prefix: { fontFamily: "Inter_600SemiBold", fontSize: 16, marginRight: 8 },
  input: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 16, paddingVertical: 8 },
  helper: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 8, lineHeight: 17 },
  cta: { marginTop: spacing.lg, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  ctaText: { fontFamily: "Inter_700Bold", fontSize: 15, letterSpacing: -0.2 },
  link: { alignItems: "center", marginTop: spacing.md },
  linkText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  legal: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center", marginTop: spacing.xl, paddingHorizontal: spacing.lg, lineHeight: 16 },
});
