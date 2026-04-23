import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useColors } from "@/hooks/useColors";
import { spacing, type } from "@/constants/theme";
import { ensureDemoHistory, loadHistory, type HistoryEntry } from "@/lib/storage";

const DAY_MS = 24 * 60 * 60 * 1000;

type RangeKey = "1d" | "7d" | "30d" | "90d" | "all";
const RANGES: { key: RangeKey; label: string; days: number | null; kicker: string }[] = [
  { key: "1d", label: "1D", days: 1, kicker: "Last 24 hours" },
  { key: "7d", label: "7D", days: 7, kicker: "Last 7 days" },
  { key: "30d", label: "30D", days: 30, kicker: "Last 30 days" },
  { key: "90d", label: "90D", days: 90, kicker: "Last 90 days" },
  { key: "all", label: "All", days: null, kicker: "All time" },
];

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [range, setRange] = useState<RangeKey>("7d");

  useFocusEffect(
    useCallback(() => {
      ensureDemoHistory().then(() => loadHistory().then(setHistory));
    }, []),
  );

  const activeRange = RANGES.find((r) => r.key === range) ?? RANGES[1];

  const filtered = useMemo(() => {
    if (activeRange.days === null) return history;
    const cutoff = Date.now() - activeRange.days * DAY_MS;
    return history.filter((e) => e.scannedAt >= cutoff);
  }, [history, activeRange]);

  const totals = useMemo(() => {
    const scam = filtered.filter((e) => e.status === "SCAM").length;
    const susp = filtered.filter((e) => e.status === "SUSPICIOUS").length;
    const safe = filtered.filter((e) => e.status === "SAFE").length;
    const moneySaved = filtered
      .filter((e) => e.status !== "SAFE" && typeof e.amount === "number")
      .reduce((s, e) => s + (e.amount ?? 0), 0);
    return { scam, susp, safe, total: filtered.length, moneySaved };
  }, [filtered]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of filtered) {
      if (e.status === "SAFE") continue;
      map.set(e.category, (map.get(e.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const topSenders = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of filtered) {
      if (e.status === "SAFE") continue;
      map.set(e.sender, (map.get(e.sender) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [filtered]);

  const maxCat = Math.max(1, ...byCategory.map(([, n]) => n));

  return (
    <Background>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + (Platform.OS === "web" ? 64 : 12),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 110),
          paddingHorizontal: spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[type.largeTitle, { color: colors.foreground }]}>Stats</Text>
        <Text style={[styles.kicker, { color: colors.mutedForeground }]}>{activeRange.kicker}</Text>

        <View style={[styles.rangeRow, { backgroundColor: colors.muted }]}>
          {RANGES.map((r) => {
            const active = r.key === range;
            return (
              <Pressable
                key={r.key}
                onPress={() => setRange(r.key)}
                style={[
                  styles.rangeChip,
                  active && {
                    backgroundColor: colors.card,
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rangeChipText,
                    { color: active ? colors.foreground : colors.mutedForeground },
                  ]}
                >
                  {r.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.heroCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.heroLabel, { color: colors.mutedForeground }]}>Money you didn't lose</Text>
          <Text style={[styles.heroValue, { color: colors.foreground }]}>
            ₹{totals.moneySaved.toLocaleString("en-IN")}
          </Text>
          <View style={[styles.heroBadge, { backgroundColor: colors.safeBg }]}>
            <View style={[styles.dot, { backgroundColor: colors.safe }]} />
            <Text style={[styles.heroBadgeText, { color: colors.safe }]}>
              Estimated from flagged messages
            </Text>
          </View>
        </View>

        <View style={styles.statRow}>
          <StatCell label="Scams" value={totals.scam} accent={colors.scam} bg={colors.card} fg={colors.foreground} muted={colors.mutedForeground} />
          <StatCell label="Suspicious" value={totals.susp} accent={colors.suspicious} bg={colors.card} fg={colors.foreground} muted={colors.mutedForeground} />
          <StatCell label="Safe" value={totals.safe} accent={colors.safe} bg={colors.card} fg={colors.foreground} muted={colors.mutedForeground} />
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground }]}>By category</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {byCategory.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No threats this week. Stay safe.</Text>
          ) : (
            byCategory.map(([cat, n], i) => (
              <View
                key={cat}
                style={[
                  styles.catRow,
                  i < byCategory.length - 1 && { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
                ]}
              >
                <Text style={[styles.catLabel, { color: colors.foreground }]}>{cat}</Text>
                <View style={styles.catBarWrap}>
                  <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                    <View style={{ width: `${(n / maxCat) * 100}%`, height: "100%", backgroundColor: colors.foreground, borderRadius: 4 }} />
                  </View>
                </View>
                <Text style={[styles.catCount, { color: colors.mutedForeground }]}>{n}</Text>
              </View>
            ))
          )}
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground }]}>Top scam senders</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {topSenders.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>None — your inbox is clean.</Text>
          ) : (
            topSenders.map(([sender, n], i) => (
              <View
                key={sender}
                style={[
                  styles.senderRow,
                  i < topSenders.length - 1 && { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
                ]}
              >
                <View style={[styles.senderIcon, { backgroundColor: colors.scamBg }]}>
                  <Feather name="alert-triangle" size={13} color={colors.scam} />
                </View>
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

function StatCell({ label, value, accent, bg, fg, muted }: {
  label: string; value: number; accent: string; bg: string; fg: string; muted: string;
}) {
  return (
    <View style={[styles.statCell, { backgroundColor: bg }]}>
      <View style={[styles.statDot, { backgroundColor: accent }]} />
      <Text style={[styles.statValue, { color: fg }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: muted }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 2, marginBottom: spacing.md },
  rangeRow: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4, marginBottom: spacing.lg },
  rangeChip: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 9 },
  rangeChipText: { fontFamily: "Inter_600SemiBold", fontSize: 13, letterSpacing: -0.1 },
  heroCard: { padding: spacing.xl, borderRadius: 20, marginBottom: spacing.md },
  heroLabel: { fontFamily: "Inter_500Medium", fontSize: 13 },
  heroValue: { fontFamily: "Inter_700Bold", fontSize: 40, marginTop: 6, letterSpacing: -1 },
  heroBadge: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: spacing.md },
  heroBadgeText: { fontFamily: "Inter_500Medium", fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.xl },
  statCell: { flex: 1, padding: spacing.md, borderRadius: 16, alignItems: "flex-start" },
  statDot: { width: 8, height: 8, borderRadius: 4, marginBottom: spacing.sm },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 26, letterSpacing: -0.5 },
  statLabel: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },
  section: { fontFamily: "Inter_500Medium", fontSize: 13, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: spacing.sm, paddingHorizontal: 4 },
  card: { borderRadius: 16, paddingHorizontal: spacing.lg, marginBottom: spacing.xl },
  catRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 12 },
  catLabel: { fontFamily: "Inter_500Medium", fontSize: 14, width: 80 },
  catBarWrap: { flex: 1 },
  barBg: { height: 6, borderRadius: 3, overflow: "hidden" },
  catCount: { fontFamily: "Inter_600SemiBold", fontSize: 13, width: 24, textAlign: "right" },
  senderRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 12 },
  senderIcon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  senderText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 14 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  empty: { fontFamily: "Inter_400Regular", fontSize: 14, paddingVertical: spacing.lg, textAlign: "center" },
});
