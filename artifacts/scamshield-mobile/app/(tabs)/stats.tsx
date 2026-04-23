import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useColors } from "@/hooks/useColors";
import { loadHistory, type HistoryEntry } from "@/lib/storage";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setHistory);
    }, []),
  );

  const week = useMemo(() => {
    const now = Date.now();
    return history.filter((e) => now - e.scannedAt < WEEK_MS);
  }, [history]);

  const totals = useMemo(() => {
    const scam = week.filter((e) => e.status === "SCAM").length;
    const susp = week.filter((e) => e.status === "SUSPICIOUS").length;
    const safe = week.filter((e) => e.status === "SAFE").length;
    const moneySaved = week
      .filter((e) => e.status !== "SAFE" && typeof e.amount === "number")
      .reduce((s, e) => s + (e.amount ?? 0), 0);
    return { scam, susp, safe, total: week.length, moneySaved };
  }, [week]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of week) {
      if (e.status === "SAFE") continue;
      map.set(e.category, (map.get(e.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [week]);

  const topSenders = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of week) {
      if (e.status === "SAFE") continue;
      map.set(e.sender, (map.get(e.sender) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [week]);

  const maxCat = Math.max(1, ...byCategory.map(([, n]) => n));

  return (
    <Background>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 96),
          paddingHorizontal: 20,
        }}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Stats</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>Last 7 days</Text>

        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.heroLabel, { color: colors.mutedForeground }]}>Money you didn't lose (est.)</Text>
          <Text style={[styles.heroValue, { color: colors.safe }]}>
            ₹{totals.moneySaved.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
            Sum of amounts mentioned in messages we flagged as scam or suspicious
          </Text>
        </View>

        <View style={styles.statRow}>
          <StatCell label="Scams blocked" value={totals.scam} color={colors.scam} bg={colors.card} border={colors.border} fg={colors.foreground} muted={colors.mutedForeground} />
          <StatCell label="Suspicious" value={totals.susp} color="#d97706" bg={colors.card} border={colors.border} fg={colors.foreground} muted={colors.mutedForeground} />
          <StatCell label="Safe" value={totals.safe} color={colors.safe} bg={colors.card} border={colors.border} fg={colors.foreground} muted={colors.mutedForeground} />
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground }]}>BY CATEGORY</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {byCategory.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No threats this week. Stay safe!</Text>
          ) : (
            byCategory.map(([cat, n]) => (
              <View key={cat} style={styles.catRow}>
                <Text style={[styles.catLabel, { color: colors.foreground }]}>{cat}</Text>
                <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                  <View style={{ width: `${(n / maxCat) * 100}%`, height: "100%", backgroundColor: colors.primary, borderRadius: 4 }} />
                </View>
                <Text style={[styles.catCount, { color: colors.mutedForeground }]}>{n}</Text>
              </View>
            ))
          )}
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground }]}>TOP SCAM SENDERS</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {topSenders.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>None — your inbox is clean.</Text>
          ) : (
            topSenders.map(([sender, n], i) => (
              <View
                key={sender}
                style={[
                  styles.senderRow,
                  i < topSenders.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                ]}
              >
                <Feather name="alert-triangle" size={14} color={colors.scam} />
                <Text style={[styles.senderText, { color: colors.foreground }]} numberOfLines={1}>{sender}</Text>
                <View style={[styles.pill, { backgroundColor: colors.scamBg }]}>
                  <Text style={[styles.pillText, { color: colors.scam }]}>{n}×</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </Background>
  );
}

function StatCell({ label, value, color, bg, border, fg, muted }: {
  label: string; value: number; color: string; bg: string; border: string; fg: string; muted: string;
}) {
  return (
    <View style={[styles.statCell, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: muted }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: "Inter_700Bold", fontSize: 26, letterSpacing: -0.4 },
  sub: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2, marginBottom: 14 },
  heroCard: { padding: 18, borderRadius: 18, borderWidth: 1, marginBottom: 12 },
  heroLabel: { fontFamily: "Inter_500Medium", fontSize: 12 },
  heroValue: { fontFamily: "Inter_700Bold", fontSize: 32, marginTop: 4, letterSpacing: -0.5 },
  heroSub: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 6, lineHeight: 16 },
  statRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  statCell: { flex: 1, padding: 12, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 22 },
  statLabel: { fontFamily: "Inter_500Medium", fontSize: 11, marginTop: 2 },
  section: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 0.6, marginBottom: 8, paddingHorizontal: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 16 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  catLabel: { fontFamily: "Inter_600SemiBold", fontSize: 12, width: 70 },
  barBg: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  catCount: { fontFamily: "Inter_500Medium", fontSize: 12, width: 22, textAlign: "right" },
  senderRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  senderText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 13 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  empty: { fontFamily: "Inter_400Regular", fontSize: 13, padding: 8, textAlign: "center" },
});
