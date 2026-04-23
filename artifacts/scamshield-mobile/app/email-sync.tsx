import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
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
    Alert.alert("Disconnect Gmail?", "Satark AI will stop reading your inbox.", [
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
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (status && !status.configured) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: 24 }]}>
        <Feather name="alert-triangle" size={32} color={colors.scam} />
        <Text style={[styles.title, { color: colors.foreground, marginTop: 12 }]}>Setup needed</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground, textAlign: "center", marginTop: 8 }]}>
          Google OAuth isn't configured on the server. Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in Replit Secrets, then come back.
        </Text>
      </View>
    );
  }

  if (status && !status.connected) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: 24 }]}>
        <Feather name="mail" size={32} color={colors.primary} />
        <Text style={[styles.title, { color: colors.foreground, marginTop: 12 }]}>Connect your Gmail</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground, textAlign: "center", marginTop: 8, marginBottom: 24 }]}>
          Satark AI will read your inbox in read-only mode and flag scam emails — automatically, in the background.
        </Text>
        <Pressable
          onPress={onConnect}
          style={({ pressed }) => [styles.cta, { backgroundColor: pressed ? colors.primary + "dd" : colors.primary }]}
        >
          <Feather name="log-in" size={16} color="#fff" />
          <Text style={styles.ctaText}>Sign in with Google</Text>
        </Pressable>
        <Text style={[styles.fine, { color: colors.mutedForeground, marginTop: 16 }]}>
          We never store your password. We use Google's OAuth and only request read-only access to Gmail.
        </Text>
      </View>
    );
  }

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
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.muted : colors.card, borderColor: colors.border }]}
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

  const threats = items.filter((i) => i.status !== "SAFE");
  const safe = items.length - threats.length;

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
          <View style={[styles.connectedBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="check-circle" size={14} color={colors.safe} />
            <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 12 }} numberOfLines={1}>
              {status?.email ?? "Connected"}
            </Text>
            <Pressable onPress={onDisconnect}>
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 11 }}>Disconnect</Text>
            </Pressable>
          </View>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            {items.length} email{items.length === 1 ? "" : "s"} from the last 24h · {threats.length} flagged · {safe} safe
          </Text>
          {error && (
            <View style={[styles.banner, { backgroundColor: colors.scamBg, borderColor: colors.scam + "33" }]}>
              <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium", fontSize: 13 }}>{error}</Text>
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
  cta: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 22, paddingVertical: 14, borderRadius: 999 },
  ctaText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  fine: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center", maxWidth: 280 },
  connectedBar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  subject: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  from: { fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 },
  snippet: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 6, lineHeight: 17 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontFamily: "Inter_700Bold", fontSize: 11 },
  banner: { padding: 10, borderRadius: 12, borderWidth: 1 },
  empty: { padding: 24, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", alignItems: "center" },
});
