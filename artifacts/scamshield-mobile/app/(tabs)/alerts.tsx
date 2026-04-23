import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { SourceIcon } from "@/components/SourceIcon";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/format";
import { spacing, type } from "@/constants/theme";
import type { AnalyzeStatus } from "@/lib/api";

type FilterKey = "all" | "high" | "medium" | "low";

function riskBucket(status?: AnalyzeStatus, confidence?: number): "high" | "medium" | "low" | "none" {
  if (!status) return "none";
  if (status === "SCAM") return "high";
  if (status === "SUSPICIOUS") return (confidence ?? 0) >= 60 ? "medium" : "low";
  return "low";
}

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "high", label: "High" },
  { key: "medium", label: "Medium" },
  { key: "low", label: "Low" },
];

export default function AlertsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scans, scanMany, scanning, items } = useScans();
  const [filter, setFilter] = useState<FilterKey>("all");

  const RISK_META = {
    high: { bg: colors.scamBg, fg: colors.scam, label: "High" },
    medium: { bg: colors.suspiciousBg, fg: colors.suspicious, label: "Medium" },
    low: { bg: colors.safeBg, fg: colors.safe, label: "Low" },
  };

  const alerts = useMemo(() => {
    return items
      .map((item) => {
        const scan = scans[item.id];
        const result = scan?.result;
        const bucket = riskBucket(result?.status, result?.confidence);
        return { item, scan, bucket };
      })
      .filter((x) => x.scan?.result && x.bucket !== "none")
      .filter((x) => filter === "all" || x.bucket === filter)
      .sort((a, b) => (b.scan?.scannedAt ?? 0) - (a.scan?.scannedAt ?? 0));
  }, [scans, items, filter]);

  const totalThreats = useMemo(() => {
    let n = 0;
    for (const item of items) {
      const s = scans[item.id]?.result?.status;
      if (s && s !== "SAFE") n += 1;
    }
    return n;
  }, [scans, items]);

  const handleScan = () => scanMany(items.map((m) => ({ id: m.id, text: m.text, category: m.category })));

  return (
    <Background>
      <View
        style={{
          paddingTop: insets.top + (Platform.OS === "web" ? 64 : 12),
          paddingHorizontal: spacing.xl,
          paddingBottom: spacing.sm,
        }}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[type.largeTitle, { color: colors.foreground }]}>Alerts</Text>
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>
              {totalThreats === 0 ? "No active threats" : `${totalThreats} active threat${totalThreats === 1 ? "" : "s"}`}
            </Text>
          </View>
          <Pressable
            onPress={handleScan}
            disabled={scanning}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: pressed ? colors.muted : colors.card, opacity: scanning ? 0.5 : 1 },
            ]}
          >
            <Feather name={scanning ? "loader" : "refresh-cw"} size={18} color={colors.foreground} />
          </Pressable>
        </View>

        <View style={styles.filtersRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filter,
                  {
                    backgroundColor: active ? colors.foreground : colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.background : colors.foreground },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(x) => x.item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 110),
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.safeBg }]}>
              <Feather name="shield" size={22} color={colors.safe} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {Object.keys(scans).length === 0 ? "No scans yet" : "Nothing to show"}
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              {Object.keys(scans).length === 0
                ? "Run a scan from the home tab to surface threats."
                : "Try a different filter to see other alerts."}
            </Text>
          </View>
        }
        renderItem={({ item: row }) => {
          const meta = RISK_META[row.bucket as "high" | "medium" | "low"];
          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/detail",
                  params: { id: row.item.id, text: row.item.text, sender: row.item.title, category: row.item.category },
                })
              }
              style={({ pressed }) => [
                styles.alertCard,
                { backgroundColor: pressed ? colors.muted : colors.card },
              ]}
            >
              <SourceIcon source={row.item.source} size={44} />
              <View style={styles.alertBody}>
                <Text style={[styles.alertTitle, { color: colors.foreground }]} numberOfLines={1}>
                  {row.item.title}
                </Text>
                <Text style={[styles.alertMeta, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {row.item.subtitle ?? row.item.source} · {timeAgo(row.scan?.scannedAt)}
                </Text>
              </View>
              <View style={[styles.riskPill, { backgroundColor: meta.bg }]}>
                <View style={[styles.riskDot, { backgroundColor: meta.fg }]} />
                <Text style={[styles.riskPillText, { color: meta.fg }]}>{meta.label}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </Background>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kicker: { fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 2 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  filtersRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.xs },
  filter: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  filterText: { fontFamily: "Inter_600SemiBold", fontSize: 13, letterSpacing: -0.1 },
  alertCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: 16 },
  alertBody: { flex: 1 },
  alertTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.2 },
  alertMeta: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  riskPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  riskDot: { width: 6, height: 6, borderRadius: 3 },
  riskPillText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  emptyCard: { alignItems: "center", padding: spacing.xxl, borderRadius: 18, gap: spacing.sm, marginTop: spacing.xl },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: spacing.xs },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 17, letterSpacing: -0.2 },
  emptyDesc: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 19 },
});
