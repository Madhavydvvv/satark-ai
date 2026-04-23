import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { analyze, type AnalyzeResult } from "@/lib/api";
import { checkPermissions, loadDeviceItems } from "@/lib/deviceLogs";
import type { ScanItem } from "@/constants/mockData";

type Verdict = AnalyzeResult & { item: ScanItem };

export default function CallWatchScreen() {
  const colors = useColors();
  const [latest, setLatest] = useState<ScanItem | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [loading, setLoading] = useState(true);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    (async () => {
      if (Platform.OS !== "android") {
        setSupported(false);
        setLoading(false);
        return;
      }
      try {
        const perms = await checkPermissions();
        if (!perms.calls) {
          setSupported(false);
          setLoading(false);
          return;
        }
        const items = await loadDeviceItems(20);
        const latestCall = items.find((i) => i.source === "CALL") ?? null;
        setLatest(latestCall);
        if (latestCall) {
          const result = await analyze(latestCall.text, latestCall.category);
          setVerdict({ ...result, item: latestCall });
        }
      } catch {
        /* noop */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const status = verdict?.status;
  const meta =
    status === "SCAM"
      ? { bg: colors.scamBg, fg: colors.scam, label: "🚨 Likely Scam Call", desc: "Don't pick up. Don't share OTP, PAN or Aadhaar." }
      : status === "SUSPICIOUS"
      ? { bg: "#fef3c7", fg: "#d97706", label: "⚠️ Suspicious Caller", desc: "Be careful — verify before sharing anything." }
      : status === "SAFE"
      ? { bg: colors.safeBg, fg: colors.safe, label: "✓ Likely Safe", desc: "No major scam signals detected." }
      : { bg: colors.muted, fg: colors.mutedForeground, label: "Analyzing…", desc: "Checking your most recent incoming call" };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 14 }}>
      <View style={[styles.heroCard, { backgroundColor: meta.bg, borderColor: meta.fg + "33" }]}>
        <Text style={[styles.heroLabel, { color: meta.fg }]}>{meta.label}</Text>
        <Text style={[styles.heroDesc, { color: colors.foreground }]}>{meta.desc}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>Most recent call</Text>
        {loading ? (
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 8 }}>
            Loading…
          </Text>
        ) : !supported ? (
          <Text style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 8, lineHeight: 20 }}>
            Call Watch needs Android + call-log permission. iOS doesn't allow third-party apps to read call history.
            {"\n\n"}Heads up: Android also doesn't let third-party apps draw an overlay during a live call without a special accessibility permission. This screen reads the most recent call from your log so you can verify it after the fact.
          </Text>
        ) : !latest ? (
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 8 }}>
            No recent calls in your log.
          </Text>
        ) : (
          <View style={{ marginTop: 8, gap: 4 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 18 }}>{latest.title}</Text>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }}>{latest.subtitle}</Text>
          </View>
        )}
      </View>

      {verdict && verdict.reasons.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>Why we flagged it</Text>
          <View style={{ marginTop: 8, gap: 6 }}>
            {verdict.reasons.map((r, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 6 }}>
                <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: meta.fg, marginTop: 7 }} />
                <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 20 }}>{r}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {verdict && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/detail",
              params: { id: verdict.item.id, text: verdict.item.text, sender: verdict.item.title, category: verdict.item.category },
            })
          }
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="arrow-right" size={16} color={colors.primary} />
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>Open full report & report this number</Text>
        </Pressable>
      )}

      {Platform.OS !== "android" && (
        <Pressable
          onPress={() => Alert.alert("Android only", "Install the Android build to use Call Watch on your real call log.")}
          style={({ pressed }) => [styles.btn, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
        >
          <Feather name="info" size={16} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 13 }}>Why is this Android-only?</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: 18, borderRadius: 18, borderWidth: 1 },
  heroLabel: { fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: -0.3 },
  heroDesc: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 6, lineHeight: 19 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  btn: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 14, borderWidth: 1, justifyContent: "center" },
});
