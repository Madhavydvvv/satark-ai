import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { SourceIcon } from "@/components/SourceIcon";
import { MOCK_ITEMS } from "@/constants/mockData";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/format";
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
  { key: "high", label: "High Risk" },
  { key: "medium", label: "Medium Risk" },
  { key: "low", label: "Low" },
];

const RISK_META = {
  high: { label: "High Risk", bg: "#fee2e2", fg: "#dc2626" },
  medium: { label: "Medium Risk", bg: "#fef3c7", fg: "#d97706" },
  low: { label: "Low", bg: "#dcfce7", fg: "#16a34a" },
};

export default function AlertsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scans, scanMany, scanning } = useScans();
  const [filter, setFilter] = useState<FilterKey>("all");

  const alerts = useMemo(() => {
    return MOCK_ITEMS
      .map((item) => {
        const scan = scans[item.id];
        const result = scan?.result;
        const bucket = riskBucket(result?.status, result?.confidence);
        return { item, scan, bucket };
      })
      .filter((x) => x.scan?.result && x.bucket !== "none")
      .filter((x) => filter === "all" || x.bucket === filter)
      .sort((a, b) => (b.scan?.scannedAt ?? 0) - (a.scan?.scannedAt ?? 0));
  }, [scans, filter]);

  const totalThreats = useMemo(() => {
    let n = 0;
    for (const item of MOCK_ITEMS) {
      const s = scans[item.id]?.result?.status;
      if (s && s !== "SAFE") n += 1;
    }
    return n;
  }, [scans]);

  const handleScan = () =>
    scanMany(MOCK_ITEMS.map((m) => ({ id: m.id, text: m.text, category: m.category })));

  return (
    <Background>
      <View
        style={{
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
          paddingHorizontal: 20,
          paddingBottom: 8,
        }}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Alerts</Text>
            {totalThreats > 0 && (
              <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
                {totalThreats} active threat{totalThreats === 1 ? "" : "s"}
              </Text>
            )}
          </View>
          <Pressable
            onPress={handleScan}
            disabled={scanning}
            style={[styles.bell, { backgroundColor: colors.card, borderColor: colors.border, opacity: scanning ? 0.6 : 1 }]}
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
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.primaryForeground : colors.foreground },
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
          paddingHorizontal: 20,
          paddingTop: 4,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 96),
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="shield" size={28} color={colors.safe} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {Object.keys(scans).length === 0 ? "No scans yet" : "No alerts in this view"}
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              {Object.keys(scans).length === 0
                ? "Run a scan from the Scan tab to surface threats."
                : "Try a different filter to see other alerts."}
            </Text>
          </View>
        }
        renderItem={({ item: row }) => {
          const meta = RISK_META[row.bucket as "high" | "medium" | "low"];
          return (
            <Pressable
              onPress={() => router.push({ pathname: "/detail", params: { id: row.item.id, text: row.item.text, sender: row.item.title, category: row.item.category } })}
              style={({ pressed }) => [
                styles.alertCard,
                {
                  backgroundColor: pressed ? colors.muted : colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <SourceIcon source={row.item.source} size={44} />
              <View style={styles.alertBody}>
                <Text style={[styles.alertTitle, { color: colors.foreground }]} numberOfLines={1}>
                  {row.item.source === "SMS" ? "Suspicious SMS" : row.item.source === "CALL" ? "Suspicious Call" : "Suspicious UPI Request"}
                </Text>
                <Text style={[styles.alertMeta, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {row.item.title} · {timeAgo(row.scan?.scannedAt)}
                </Text>
              </View>
              <View style={[styles.riskPill, { backgroundColor: meta.bg }]}>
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    letterSpacing: -0.4,
  },
  headerSub: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 2,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  filtersRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    marginBottom: 4,
  },
  filter: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  alertBody: { flex: 1 },
  alertTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  alertMeta: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  riskPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  riskPillText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  emptyCard: {
    alignItems: "center",
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  emptyDesc: { fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" },
});
