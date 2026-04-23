import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { spacing } from "@/constants/theme";
import { disconnectGoogle, getGoogleAuthUrl, getGoogleStatus, syncGmail, type GmailScanItem, type GoogleStatus } from "@/lib/api";

export default function EmailSyncScreen() {
  const colors = useColors();
  const { seedScan } = useScans();
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [items, setItems] = useState<GmailScanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const st = await getGoogleStatus();
      setStatus(st);
      if (!st.connected) {
        setItems([]);
        return;
      }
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

  const onConnect = async () => {
    try {
      await WebBrowser.openBrowserAsync(getGoogleAuthUrl());
      await load();
    } catch (e) {
      Alert.alert("Sign-in failed", e instanceof Error ? e.message : "Try again");
    }
  };

  const onDisconnect = async () => {
    Alert.alert("Disconnect Gmail?", "Satark will stop reading your inbox.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: async () => {
          await disconnectGoogle();
          await load();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  if (status && !status.configured) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.xxl }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.scamBg }]}>
          <Feather name="alert-triangle" size={26} color={colors.scam} />
        </View>
        <Text style={[styles.bigTitle, { color: colors.foreground, marginTop: spacing.lg }]}>Setup needed</Text>
        <Text style={[styles.bigSub, { color: colors.mutedForeground }]}>
          Google OAuth isn't configured on the server.
        </Text>
      </View>
    );
  }

  if (status && !status.connected) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.xxl }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.accent }]}>
          <Feather name="mail" size={28} color={colors.foreground} />
        </View>
        <Text style={[styles.bigTitle, { color: colors.foreground, marginTop: spacing.lg }]}>Connect your Gmail</Text>
        <Text style={[styles.bigSub, { color: colors.mutedForeground }]}>
          Satark reads your inbox, flags scam emails, and notifies you — automatically, in the background.
        </Text>
        <Pressable
          onPress={onConnect}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: pressed ? colors.foreground + "dd" : colors.foreground },
          ]}
        >
          <Feather name="log-in" size={16} color={colors.background} />
          <Text style={[styles.ctaText, { color: colors.background }]}>Sign in with Google</Text>
        </Pressable>
        <Text style={[styles.fine, { color: colors.mutedForeground }]}>
          Read-only access via Google OAuth. We never store your password.
        </Text>
      </View>
    );
  }

  const renderItem = ({ item }: { item: GmailScanItem }) => {
    const meta = item.status === "SCAM"
      ? { bg: colors.scamBg, fg: colors.scam, label: "Scam" }
      : item.status === "SUSPICIOUS"
      ? { bg: colors.suspiciousBg, fg: colors.suspicious, label: "Suspicious" }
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
          { backgroundColor: pressed ? colors.muted : colors.card },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.subject, { color: colors.foreground }]} numberOfLines={1}>{item.subject || "(no subject)"}</Text>
          <Text style={[styles.from, { color: colors.mutedForeground }]} numberOfLines={1}>{item.from}</Text>
          <Text style={[styles.snippet, { color: colors.mutedForeground }]} numberOfLines={2}>{item.snippet}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: meta.bg }]}>
          <View style={[styles.pillDot, { backgroundColor: meta.fg }]} />
          <Text style={[styles.pillText, { color: meta.fg }]}>{meta.label}</Text>
        </View>
      </Pressable>
    );
  };

  const threats = items.filter((i) => i.status !== "SAFE");
  const safe = items.length - threats.length;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.sm, paddingBottom: 40 }}
      data={items}
      keyExtractor={(i) => i.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.foreground} />}
      ListHeaderComponent={
        <View style={{ marginBottom: spacing.sm, gap: spacing.md }}>
          <Text style={[styles.title, { color: colors.foreground }]}>Today's inbox</Text>
          <View style={[styles.connectedBar, { backgroundColor: colors.card }]}>
            <View style={[styles.dot, { backgroundColor: colors.safe }]} />
            <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }} numberOfLines={1}>
              {status?.email ?? "Connected"}
            </Text>
            <Pressable onPress={onDisconnect}>
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 12 }}>Disconnect</Text>
            </Pressable>
          </View>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            {items.length} email{items.length === 1 ? "" : "s"} · {threats.length} flagged · {safe} safe
          </Text>
          {error && (
            <View style={[styles.banner, { backgroundColor: colors.scamBg }]}>
              <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium", fontSize: 13 }}>{error}</Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={[styles.empty, { backgroundColor: colors.card }]}>
          <Feather name="inbox" size={28} color={colors.mutedForeground} />
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15, marginTop: spacing.sm }}>
            {note ?? "No emails to scan"}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 4, textAlign: "center" }}>
            Pull down to refresh once new mail arrives.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  bigTitle: { fontFamily: "Inter_700Bold", fontSize: 24, letterSpacing: -0.4 },
  bigSub: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", marginTop: spacing.sm, marginBottom: spacing.xl, lineHeight: 21, maxWidth: 300 },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.5 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 13 },
  cta: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 999 },
  ctaText: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.2 },
  fine: { fontFamily: "Inter_400Regular", fontSize: 12, textAlign: "center", maxWidth: 280, marginTop: spacing.lg },
  connectedBar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: spacing.md, paddingVertical: 12, borderRadius: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, padding: spacing.md, borderRadius: 14 },
  subject: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.2 },
  from: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  snippet: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 6, lineHeight: 18 },
  pill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  banner: { padding: spacing.md, borderRadius: 12 },
  empty: { padding: spacing.xxl, borderRadius: 18, alignItems: "center" },
});
