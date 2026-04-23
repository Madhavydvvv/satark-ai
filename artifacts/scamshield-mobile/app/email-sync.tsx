import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { syncGmail, type GmailScanItem } from "@/lib/api";

export default function EmailSyncScreen() {
  const colors = useColors();
  const { seedScan } = useScans();
  const [items, setItems] = useState<GmailScanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await syncGmail();
      setItems(data.messages);
      setNote(data.note ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't sync Gmail");
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await load();
      setLoading(false);
    })();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const threats = items.filter((i) => i.status !== "SAFE");
  const safe = items.length - threats.length;

  const renderItem = ({ item }: { item: GmailScanItem }) => {
    const meta = item.status === "SCAM"
      ? { bg: colors.scamBg, fg: colors.scam, label: "Scam" }
      : item.status === "SUSPICIOUS"
      ? { bg: "#fef3c7", fg: "#d97706", label: "Suspicious" }
      : { bg: colors.safeBg, fg: colors.safe, label: "Safe" };
    return (
      <Pressable
        onPress={() => {
          seedScan(item.id, {
            status: item.status,
            confidence: item.confidence,
            language: item.language,
            category: item.category,
            reasons: item.reasons,
            highlights: item.highlights,
            urls: item.urls,
          });
          router.push({
            pathname: "/detail",
            params: {
              id: item.id,
              text: `From: ${item.from}\nSubject: ${item.subject}\n\n${item.snippet}`,
              sender: item.from,
              category: "EMAIL",
            },
          });
        }}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.subject, { color: colors.foreground }]} numberOfLines={1}>{item.subject || "(no subject)"}</Text>
          <Text style={[styles.from, { color: colors.mutedForeground }]} numberOfLines={1}>{item.from}</Text>
          <Text style={[styles.snippet, { color: colors.mutedForeground }]} numberOfLines={2}>{item.snippet}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: meta.bg }]}>
          <Text style={[styles.pillText, { color: meta.fg }]}>{meta.label}</Text>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 12 }}>
          Reading your inbox…
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }}
      data={items}
      keyExtractor={(i) => i.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View style={{ marginBottom: 8, gap: 8 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>Today's inbox</Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            {items.length} email{items.length === 1 ? "" : "s"} from the last 24h · {threats.length} flagged · {safe} safe
          </Text>
          {error && (
            <View style={[styles.banner, { backgroundColor: colors.scamBg, borderColor: colors.scam + "33" }]}>
              <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium", fontSize: 13 }}>{error}</Text>
              <Text style={{ color: colors.scam, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 4 }}>
                If this says &quot;insufficient permissions&quot;, the connected Gmail account doesn't grant inbox-list scope. Reconnect with full read access.
              </Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Feather name="inbox" size={28} color={colors.mutedForeground} />
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14, marginTop: 8 }}>
            {note ?? "No emails to scan"}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4, textAlign: "center" }}>
            Pull down to refresh once new mail arrives.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Inter_700Bold", fontSize: 22 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  subject: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  from: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 },
  snippet: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 6, lineHeight: 17 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontFamily: "Inter_700Bold", fontSize: 11 },
  banner: { padding: 10, borderRadius: 12, borderWidth: 1 },
  empty: { padding: 24, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", alignItems: "center" },
});
