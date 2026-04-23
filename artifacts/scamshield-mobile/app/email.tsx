import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";

const SAMPLES = [
  {
    id: "sample-icici",
    label: "Fake ICICI security alert",
    sender: "icici-security@secure-icicibank-verify.com",
    subject: "Urgent: Your account will be suspended in 24 hours",
    body:
      "Dear Customer,\n\nWe detected unusual activity on your account. To avoid suspension, click the link below and re-verify your KYC details immediately.\n\nhttp://icici-verify.tk/login\n\nFailure to act will result in permanent block.\n\n— ICICI Security Team",
  },
  {
    id: "sample-aws",
    label: "Real AWS billing notice",
    sender: "no-reply@amazon.com",
    subject: "Your AWS invoice for April is available",
    body:
      "Hello,\n\nYour AWS invoice for April 2026 is now available in your billing console. Total: $12.40 USD. No action required.\n\nView in console: https://console.aws.amazon.com/billing/\n\nAmazon Web Services",
  },
];

export default function EmailScreen() {
  const colors = useColors();
  const { scanItem } = useScans();
  const [sender, setSender] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const composedText = useMemo(() => {
    return [
      sender ? `From: ${sender}` : "",
      subject ? `Subject: ${subject}` : "",
      body,
    ]
      .filter(Boolean)
      .join("\n\n")
      .trim();
  }, [sender, subject, body]);

  const canSubmit = composedText.length >= 12;

  const onScan = () => {
    if (!canSubmit) return;
    const id = `email-${Date.now()}`;
    scanItem(id, composedText, "EMAIL");
    router.push({
      pathname: "/detail",
      params: {
        id,
        text: composedText,
        sender: sender || subject || "Email",
        category: "EMAIL",
      },
    });
  };

  const loadSample = (s: (typeof SAMPLES)[number]) => {
    setSender(s.sender);
    setSubject(s.subject);
    setBody(s.body);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 80, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>Email Scam Check</Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            Paste a suspicious email here. Satark AI will check the sender, subject, body, and any links inside.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>FROM</Text>
          <TextInput
            value={sender}
            onChangeText={setSender}
            placeholder="sender@example.com"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>SUBJECT</Text>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Urgent: Verify your account"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>BODY</Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Paste the email body here…"
            placeholderTextColor={colors.mutedForeground}
            multiline
            textAlignVertical="top"
            style={[styles.input, styles.bodyInput, { color: colors.foreground }]}
          />
        </View>

        <Pressable
          onPress={onScan}
          disabled={!canSubmit}
          style={({ pressed }) => [
            styles.scanBtn,
            {
              backgroundColor: !canSubmit ? colors.muted : pressed ? colors.primary + "dd" : colors.primary,
            },
          ]}
        >
          <Feather name="shield" size={16} color={!canSubmit ? colors.mutedForeground : "#fff"} />
          <Text style={[styles.scanBtnText, { color: !canSubmit ? colors.mutedForeground : "#fff" }]}>
            Scan email
          </Text>
        </Pressable>

        <Text style={[styles.label, { color: colors.mutedForeground, marginTop: 6 }]}>TRY A SAMPLE</Text>
        <View style={{ gap: 8 }}>
          {SAMPLES.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => loadSample(s)}
              style={({ pressed }) => [
                styles.sampleBtn,
                { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="mail" size={14} color={colors.foreground} />
              <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13, flex: 1 }}>
                {s.label}
              </Text>
              <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.mutedForeground, marginTop: 6 }]}>OR LET US SCAN AUTOMATICALLY</Text>
        <Pressable
          onPress={() => router.push("/email-sync")}
          style={({ pressed }) => [styles.sampleBtn, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
        >
          <Feather name="inbox" size={14} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Scan today's Gmail inbox</Text>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 }}>Reads the connected Gmail account, last 24h</Text>
          </View>
          <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
        </Pressable>
        <Pressable
          onPress={() => router.push("/email-inbox")}
          style={({ pressed }) => [styles.sampleBtn, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
        >
          <Feather name="corner-down-right" size={14} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Forwarded inbox</Text>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 }}>Auto-forward suspicious mail to a Satark address</Text>
          </View>
          <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
        </Pressable>

        <Text style={[styles.helper, { color: colors.mutedForeground }]}>
          Tip: in Gmail or Outlook, tap the email's three-dot menu → Share → copy text, then paste it here.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: -0.3 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  card: { padding: 12, borderRadius: 14, borderWidth: 1 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  input: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    paddingTop: 6,
    paddingBottom: 2,
  },
  bodyInput: { minHeight: 140, paddingTop: 8 },
  scanBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  scanBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  sampleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  helper: { fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 16, marginTop: 6 },
});
