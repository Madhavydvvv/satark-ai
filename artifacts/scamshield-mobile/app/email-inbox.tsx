import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { listForwarded, type ForwardedItem } from "@/lib/api";

const FORWARD_ADDRESS = process.env.EXPO_PUBLIC_FORWARD_ADDRESS ?? "scan@your-domain.com";

export default function EmailInboxScreen() {
  const colors = useColors();
  const { seedScan } = useScans();
  const [items, setItems] = useState<ForwardedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await listForwarded();
      setItems(data.messages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't fetch inbox");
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

  const copyAddress = async () => {
    await Clipboard.setStringAsync(FORWARD_ADDRESS);
    Alert.alert("Copied", `${FORWARD_ADDRESS} copied to clipboard.`);
  };

  const renderItem = ({ item }: { item: ForwardedItem }) => {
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
            language: "en",
            category: "EMAIL",
            reasons: item.reasons,
            highlights: item.highlights,
            urls: item.urls,
          });
          router.push({
            pathname: "/detail",
            params: {
              id: item.id,
              text: `From: ${item.from}\nSubject: ${item.subject}\n\n${item.preview}`,
              sender: item.from,
              category: "EMAIL",
            },
          });
        }}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.subject, { color: colors.foreground }]} numberOfLines={1}>{item.subject || "(no subject)"}</Text>
          <Text style={[styles.from, { color: colors.mutedForeground }]} numberOfLines={1}>{item.from}</Text>
          <Text style={[styles.snippet, { color: colors.mutedForeground }]} numberOfLines={2}>{item.preview}</Text>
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
        <View style={{ gap: 10, marginBottom: 6 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>Forwarded inbox</Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            Forward any suspicious email to the address below — we'll scan it instantly and show the verdict here.
          </Text>
          <Pressable
            onPress={copyAddress}
            style={({ pressed }) => [styles.addressCard, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.addressLabel, { color: colors.mutedForeground }]}>FORWARD TO</Text>
              <Text style={[styles.address, { color: colors.foreground }]} numberOfLines={1}>{FORWARD_ADDRESS}</Text>
            </View>
            <Feather name="copy" size={16} color={colors.primary} />
          </Pressable>
          <View style={[styles.setupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.setupTitle, { color: colors.foreground }]}>One-time setup</Text>
            <Text style={[styles.setupStep, { color: colors.mutedForeground }]}>
              1. In Gmail open Settings → Filters → Create new
            </Text>
            <Text style={[styles.setupStep, { color: colors.mutedForeground }]}>
              2. Match keywords like &quot;OTP&quot;, &quot;KYC&quot;, &quot;refund&quot;, &quot;winner&quot;, &quot;suspended&quot;
            </Text>
            <Text style={[styles.setupStep, { color: colors.mutedForeground }]}>
              3. Set action: Forward to → {FORWARD_ADDRESS}
            </Text>
          </View>
          {error && (
            <View style={[styles.banner, { backgroundColor: colors.scamBg, borderColor: colors.scam + "33" }]}>
              <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium", fontSize: 13 }}>{error}</Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Feather name="mail" size={28} color={colors.mutedForeground} />
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14, marginTop: 8 }}>
            No forwarded emails yet
          </Text>
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4, textAlign: "center" }}>
            Forward an email to the address above to test it.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Inter_700Bold", fontSize: 22 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  addressCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  addressLabel: { fontFamily: "Inter_600SemiBold", fontSize: 10, letterSpacing: 0.6 },
  address: { fontFamily: "Inter_700Bold", fontSize: 14, marginTop: 2 },
  setupCard: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  setupTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13, marginBottom: 4 },
  setupStep: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  subject: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  from: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 },
  snippet: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 6, lineHeight: 17 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontFamily: "Inter_700Bold", fontSize: 11 },
  banner: { padding: 10, borderRadius: 12, borderWidth: 1 },
  empty: { padding: 24, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", alignItems: "center" },
});
