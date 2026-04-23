import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { ScanDial } from "@/components/ScanDial";
import { SourceIcon } from "@/components/SourceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/lib/format";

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
    const arr = items
      .map((item) => ({ item, scan: scans[item.id] }))
      .filter((x) => x.scan?.result || x.scan?.error)
      .sort((a, b) => (b.scan?.scannedAt ?? 0) - (a.scan?.scannedAt ?? 0))
      .slice(0, 4);
    return arr;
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
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 96),
          paddingHorizontal: 20,
        }}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Satark AI</Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
              {liveMode ? "Live • SMS & Call Inbox" : "Demo • Sample data"}
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate("/alerts")}
            style={[styles.bell, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Feather name="bell" size={18} color={colors.foreground} />
            {stats.threats > 0 && (
              <View style={[styles.bellDot, { backgroundColor: colors.scam, borderColor: colors.card }]} />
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

        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push("/call-watch")}
            style={({ pressed }) => [styles.quickCard, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.primary + "15" }]}>
              <Feather name="phone-incoming" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickTitle, { color: colors.foreground }]}>Call Watch</Text>
            <Text style={[styles.quickSub, { color: colors.mutedForeground }]}>Verify your last call</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/email-sync")}
            style={({ pressed }) => [styles.quickCard, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.primary + "15" }]}>
              <Feather name="mail" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickTitle, { color: colors.foreground }]}>Email auto-scan</Text>
            <Text style={[styles.quickSub, { color: colors.mutedForeground }]}>Reads your inbox automatically</Text>
          </Pressable>
        </View>

        <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.statsRow}>
            <View style={styles.statsLeft}>
              <Text style={[styles.statsLabel, { color: colors.foreground }]}>Last Scan</Text>
            </View>
            <View style={[styles.timePill, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.timePillText, { color: colors.secondaryForeground }]}>
                {timeAgo(lastScanAt)}
              </Text>
            </View>
          </View>
          <View style={styles.statsNumbers}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{stats.scanned}</Text>
              <Text style={[styles.statKey, { color: colors.mutedForeground }]}>Items Scanned</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: stats.threats > 0 ? colors.scam : colors.foreground }]}>
                {stats.threats}
              </Text>
              <Text style={[styles.statKey, { color: colors.mutedForeground }]}>Threats Found</Text>
            </View>
          </View>
          <View
            style={[
              styles.banner,
              {
                backgroundColor: stats.threats > 0 ? colors.scamBg : colors.safeBg,
                borderColor: (stats.threats > 0 ? colors.scam : colors.safe) + "33",
              },
            ]}
          >
            <Feather
              name={stats.threats > 0 ? "alert-octagon" : "check-circle"}
              size={14}
              color={stats.threats > 0 ? colors.scam : colors.safe}
            />
            <Text style={[styles.bannerText, { color: stats.threats > 0 ? colors.scam : colors.safe }]}>
              {stats.scanned === 0
                ? "Tap the dial to run your first scan"
                : stats.threats > 0
                ? `${stats.threats} threat${stats.threats === 1 ? "" : "s"} need${stats.threats === 1 ? "s" : ""} your attention`
                : "All clear! No threats detected"}
            </Text>
          </View>
        </View>

        <View style={styles.recentHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Scans</Text>
          {recent.length > 0 && (
            <Pressable onPress={() => router.navigate("/alerts")}>
              <Text style={[styles.sectionAction, { color: colors.primary }]}>See all</Text>
            </Pressable>
          )}
        </View>

        {recent.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="search" size={20} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No scans yet. Run a scan to see results here.
            </Text>
          </View>
        ) : (
          <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {recent.map(({ item, scan }, i) => (
              <Pressable
                key={item.id}
                onPress={() => router.push({ pathname: "/detail", params: { id: item.id, text: item.text, sender: item.title, category: item.category } })}
                style={({ pressed }) => [
                  styles.listRow,
                  i < recent.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  pressed && { backgroundColor: colors.muted },
                ]}
              >
                <SourceIcon source={item.source} />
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
      </ScrollView>
    </Background>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    letterSpacing: -0.4,
  },
  headerSub: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    marginTop: 2,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    position: "relative",
  },
  bellDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  dialWrap: {
    alignItems: "center",
    marginVertical: 12,
  },
  quickRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    marginBottom: 4,
  },
  quickCard: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    marginTop: 4,
  },
  quickSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
  },
  statsCard: {
    marginTop: 8,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statsLeft: {},
  statsLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  timePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  timePillText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  statsNumbers: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    letterSpacing: -0.5,
  },
  statKey: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    marginHorizontal: 4,
  },
  banner: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    flex: 1,
  },
  recentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  sectionAction: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  emptyText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  list: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  listText: {
    flex: 1,
  },
  listTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  listSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 2,
  },
});
