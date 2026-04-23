import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo } from "react";
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { ScanDial } from "@/components/ScanDial";
import { SourceIcon } from "@/components/SourceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/format";
import { spacing, type } from "@/constants/theme";

export default function ScanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scans, scanMany, scanning, lastScanAt, items, liveMode } = useScans();

  const stats = useMemo(() => {
    let scanned = 0;
    let threats = 0;
    for (const item of items) {
      const r = scans[item.id]?.result;
      if (r) {
        scanned += 1;
        if (r.status !== "SAFE") threats += 1;
      }
    }
    return { scanned, threats, total: items.length || 1 };
  }, [scans, items]);

  const recent = useMemo(() => {
    return items
      .map((item) => ({ item, scan: scans[item.id] }))
      .filter((x) => x.scan?.result || x.scan?.error)
      .sort((a, b) => (b.scan?.scannedAt ?? 0) - (a.scan?.scannedAt ?? 0))
      .slice(0, 5);
  }, [scans, items]);

  const progress = stats.scanned / stats.total;
  const handleScan = () => {
    if (scanning) return;
    scanMany(items.map((m) => ({ id: m.id, text: m.text, category: m.category })));
  };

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
        <View style={styles.headerRow}>
          <Image
            source={require("@/assets/images/logo-mark-transparent.png")}
            style={styles.brandMark}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={[type.largeTitle, { color: colors.foreground }]}>Satark AI</Text>
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>
              {liveMode ? "Live · SMS & call inbox" : "Demo · Sample data"}
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate("/alerts")}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: pressed ? colors.muted : colors.card },
            ]}
          >
            <Feather name="bell" size={18} color={colors.foreground} />
            {stats.threats > 0 && (
              <View style={[styles.bellDot, { backgroundColor: colors.scam, borderColor: colors.background }]} />
            )}
          </Pressable>
        </View>

        <View style={styles.dialWrap}>
          <ScanDial
            progress={progress}
            scanning={scanning}
            threats={stats.threats}
            onPress={handleScan}
          />
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <View style={styles.summaryHead}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
              {timeAgo(lastScanAt) === "—" ? "No scan yet" : `Updated ${timeAgo(lastScanAt)}`}
            </Text>
            <View
              style={[
                styles.statusChip,
                { backgroundColor: stats.threats > 0 ? colors.scamBg : colors.safeBg },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: stats.threats > 0 ? colors.scam : colors.safe },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: stats.threats > 0 ? colors.scam : colors.safe },
                ]}
              >
                {stats.scanned === 0
                  ? "Ready"
                  : stats.threats > 0
                  ? `${stats.threats} threat${stats.threats === 1 ? "" : "s"}`
                  : "All clear"}
              </Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryStat}>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>{stats.scanned}</Text>
              <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>Scanned</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.separator }]} />
            <View style={styles.summaryStat}>
              <Text
                style={[
                  styles.summaryValue,
                  { color: stats.threats > 0 ? colors.scam : colors.foreground },
                ]}
              >
                {stats.threats}
              </Text>
              <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>Threats</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.separator }]} />
            <View style={styles.summaryStat}>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>{items.length}</Text>
              <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>Inbox</Text>
            </View>
          </View>
        </View>

        <View style={styles.quickRow}>
          <QuickAction
            icon="phone-incoming"
            title="Call Watch"
            sub="Verify last call"
            onPress={() => router.push("/call-watch")}
            colors={colors}
          />
          <QuickAction
            icon="mail"
            title="Email scan"
            sub="Read your inbox"
            onPress={() => router.push("/email-sync")}
            colors={colors}
          />
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground }]}>Recent activity</Text>
        {recent.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Feather name="search" size={18} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No scans yet. Tap the dial to begin.
            </Text>
          </View>
        ) : (
          <View style={[styles.list, { backgroundColor: colors.card }]}>
            {recent.map(({ item, scan }, i) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push({
                    pathname: "/detail",
                    params: { id: item.id, text: item.text, sender: item.title, category: item.category },
                  })
                }
                style={({ pressed }) => [
                  styles.listRow,
                  i < recent.length - 1 && {
                    borderBottomColor: colors.separator,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  },
                  pressed && { backgroundColor: colors.muted },
                ]}
              >
                <SourceIcon source={item.source} size={36} />
                <View style={styles.listText}>
                  <Text style={[styles.listTitle, { color: colors.foreground }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.listSubtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
                <StatusBadge status={scan?.result?.status} loading={scan?.loading} error={!!scan?.error} />
              </Pressable>
            ))}
          </View>
        )}

        {recent.length > 0 && (
          <Pressable
            onPress={() => router.navigate("/alerts")}
            style={({ pressed }) => [styles.seeAll, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.seeAllText, { color: colors.foreground }]}>See all alerts</Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </ScrollView>
    </Background>
  );
}

function QuickAction({
  icon,
  title,
  sub,
  onPress,
  colors,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
  sub: string;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickCard,
        { backgroundColor: pressed ? colors.muted : colors.card },
      ]}
    >
      <View style={[styles.quickIcon, { backgroundColor: colors.accent }]}>
        <Feather name={icon} size={18} color={colors.foreground} />
      </View>
      <Text style={[styles.quickTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.quickSub, { color: colors.mutedForeground }]}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  brandMark: { width: 40, height: 40 },
  kicker: { fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 2 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  bellDot: { position: "absolute", top: 9, right: 10, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  dialWrap: { alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.xl },
  summaryCard: { padding: spacing.xl, borderRadius: 20, marginTop: spacing.sm },
  summaryHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  summaryLabel: { fontFamily: "Inter_500Medium", fontSize: 12 },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryStat: { flex: 1 },
  summaryValue: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.6 },
  summaryKey: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },
  summaryDivider: { width: StyleSheet.hairlineWidth, height: 32, marginHorizontal: spacing.sm },
  quickRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg, marginBottom: spacing.xl },
  quickCard: { flex: 1, padding: spacing.lg, borderRadius: 18, gap: 6 },
  quickIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  quickTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.2 },
  quickSub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  section: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
    paddingHorizontal: 4,
  },
  emptyCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: spacing.lg, borderRadius: 16 },
  emptyText: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 14 },
  list: { borderRadius: 16, overflow: "hidden" },
  listRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  listText: { flex: 1 },
  listTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.1 },
  listSubtitle: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: spacing.md, padding: spacing.sm },
  seeAllText: { fontFamily: "Inter_500Medium", fontSize: 14 },
});
