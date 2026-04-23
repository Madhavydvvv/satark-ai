import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { spacing } from "@/constants/theme";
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
      ? { bg: colors.scamBg, fg: colors.scam, label: "Likely scam call", desc: "Don't pick up. Don't share OTP, PAN or Aadhaar." }
      : status === "SUSPICIOUS"
      ? { bg: colors.suspiciousBg, fg: colors.suspicious, label: "Suspicious caller", desc: "Be careful — verify before sharing anything." }
      : status === "SAFE"
      ? { bg: colors.safeBg, fg: colors.safe, label: "Looks safe", desc: "No major scam signals detected." }
      : { bg: colors.muted, fg: colors.mutedForeground, label: "Analyzing", desc: "Checking your most recent incoming call." };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.heroCard, { backgroundColor: meta.bg }]}>
        <View style={styles.heroHead}>
          <View style={[styles.dot, { backgroundColor: meta.fg }]} />
          <Text style={[styles.heroLabel, { color: meta.fg }]}>{meta.label}</Text>
        </View>
        <Text style={[styles.heroDesc, { color: colors.foreground }]}>{meta.desc}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>Most recent call</Text>
        {loading ? (
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 14, marginTop: spacing.sm }}>
            Loading…
          </Text>
        ) : !supported ? (
          <Text style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, marginTop: spacing.sm, lineHeight: 21 }}>
            Call Watch needs Android plus call-log permission. iOS doesn't allow apps to read call history.
          </Text>
        ) : !latest ? (
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 14, marginTop: spacing.sm }}>
            No recent calls in your log.
          </Text>
        ) : (
          <View style={{ marginTop: spacing.sm, gap: 4 }}>
            <Text style={{ color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: -0.3 }}>{latest.title}</Text>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }}>{latest.subtitle}</Text>
          </View>
        )}
      </View>

      {verdict && verdict.reasons.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>Why we flagged it</Text>
          <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
            {verdict.reasons.map((r, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: meta.fg, marginTop: 9 }} />
                <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 }}>{r}</Text>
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
            { backgroundColor: pressed ? colors.muted : colors.card },
          ]}
        >
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>
            Open full report
          </Text>
          <Feather name="arrow-right" size={16} color={colors.foreground} />
        </Pressable>
      )}

      {Platform.OS !== "android" && (
        <Pressable
          onPress={() => Alert.alert("Android only", "Install the Android build to use Call Watch on your real call log.")}
          style={({ pressed }) => [styles.btn, { backgroundColor: pressed ? colors.muted : colors.card }]}
        >
          <Feather name="info" size={16} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 14 }}>Why is this Android-only?</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: spacing.xl, borderRadius: 20 },
  heroHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  heroLabel: { fontFamily: "Inter_700Bold", fontSize: 20, letterSpacing: -0.3 },
  heroDesc: { fontFamily: "Inter_400Regular", fontSize: 14, marginTop: spacing.sm, lineHeight: 20 },
  card: { padding: spacing.lg, borderRadius: 16 },
  cardLabel: { fontFamily: "Inter_500Medium", fontSize: 12, letterSpacing: 0.3, textTransform: "uppercase" },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: spacing.lg, borderRadius: 14 },
});
