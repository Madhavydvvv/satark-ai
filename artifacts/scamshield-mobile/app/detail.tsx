import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { StatusBadge } from "@/components/StatusBadge";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import { spacing } from "@/constants/theme";
import { openBlockSender, openReport, REPORT_TARGETS } from "@/lib/reportLinks";
import { addBlocked, appendHistory, extractAmount, loadBlocked } from "@/lib/storage";

function HighlightedText({ text, highlights, color, hiBg, hiFg }: {
  text: string; highlights: string[]; color: string; hiBg: string; hiFg: string;
}) {
  const segments = useMemo(() => {
    if (!highlights.length) return [{ text, hi: false }];
    const ranges: { start: number; end: number }[] = [];
    for (const h of highlights) {
      if (!h) continue;
      const start = text.indexOf(h);
      if (start >= 0) ranges.push({ start, end: start + h.length });
    }
    ranges.sort((a, b) => a.start - b.start);
    const merged: typeof ranges = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r.start < last.end) continue;
      merged.push(r);
    }
    const out: { text: string; hi: boolean }[] = [];
    let cursor = 0;
    for (const r of merged) {
      if (r.start > cursor) out.push({ text: text.slice(cursor, r.start), hi: false });
      out.push({ text: text.slice(r.start, r.end), hi: true });
      cursor = r.end;
    }
    if (cursor < text.length) out.push({ text: text.slice(cursor), hi: false });
    return out;
  }, [text, highlights]);

  return (
    <Text style={{ color, fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 }}>
      {segments.map((s, i) =>
        s.hi ? (
          <Text key={i} style={{ backgroundColor: hiBg, color: hiFg, fontFamily: "Inter_600SemiBold" }}>
            {s.text}
          </Text>
        ) : (
          <Text key={i}>{s.text}</Text>
        ),
      )}
    </Text>
  );
}

export default function DetailScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ id: string; text: string; sender?: string; category?: string }>();
  const { scans, scanItem } = useScans();
  const id = params.id ?? "unknown";
  const text = params.text ?? "";
  const scan = scans[id];

  useEffect(() => {
    if (!scan && text) scanItem(id, text, params.category ?? "AUTO");
  }, [id, text, params.category, scan, scanItem]);

  const result = scan?.result;
  const loading = scan?.loading;
  const errorMsg = scan?.error;
  const [blocked, setBlocked] = useState<string[]>([]);

  useEffect(() => {
    loadBlocked().then(setBlocked);
  }, []);

  useEffect(() => {
    if (result && params.sender) {
      appendHistory({
        id,
        source: params.category === "UPI" ? "UPI" : params.category === "OTHER" ? "CALL" : "SMS",
        sender: params.sender,
        status: result.status,
        category: result.category,
        amount: extractAmount(text),
        scannedAt: Date.now(),
      });
    }
  }, [result, id, text, params.sender, params.category]);

  const isBlocked = !!params.sender && blocked.includes(params.sender);
  const isThreat = result && result.status !== "SAFE";

  const verdictMeta =
    result?.status === "SCAM"
      ? { bg: colors.scamBg, fg: colors.scam, label: "Scam detected", desc: "Don't reply, click links, or share OTP." }
      : result?.status === "SUSPICIOUS"
      ? { bg: colors.suspiciousBg, fg: colors.suspicious, label: "Suspicious", desc: "Verify before taking any action." }
      : result?.status === "SAFE"
      ? { bg: colors.safeBg, fg: colors.safe, label: "Looks safe", desc: "No major scam signals detected." }
      : null;

  const handleBlock = async () => {
    if (!params.sender) return;
    const next = await addBlocked(params.sender);
    setBlocked(next);
    Alert.alert("Saved to block list", "Satark will hide this sender from your alerts.", [
      { text: "Open dialer", onPress: () => openBlockSender(params.sender ?? "") },
      { text: "OK" },
    ]);
  };

  const handleCopy = async () => {
    if (!params.sender) return;
    await Clipboard.setStringAsync(params.sender);
    Alert.alert("Copied", `${params.sender} copied to clipboard.`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}
      showsVerticalScrollIndicator={false}
    >
      {verdictMeta && (
        <View style={[styles.verdictHero, { backgroundColor: verdictMeta.bg }]}>
          <View style={styles.verdictHead}>
            <View style={[styles.verdictDot, { backgroundColor: verdictMeta.fg }]} />
            <Text style={[styles.verdictLabel, { color: verdictMeta.fg }]}>{verdictMeta.label}</Text>
            {typeof result?.confidence === "number" && (
              <Text style={[styles.verdictConfidence, { color: verdictMeta.fg }]}>
                {result.confidence}% confidence
              </Text>
            )}
          </View>
          <Text style={[styles.verdictDesc, { color: colors.foreground }]}>{verdictMeta.desc}</Text>
          {result && (
            <Text style={[styles.verdictMeta, { color: colors.mutedForeground }]}>
              {result.category} ·{" "}
              {result.language === "hi" ? "हिन्दी" : result.language === "hinglish" ? "Hinglish" : "English"}
            </Text>
          )}
        </View>
      )}

      {loading && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <ActivityIndicator size="small" color={colors.foreground} />
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 14 }}>Analyzing…</Text>
          </View>
        </View>
      )}

      {errorMsg && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.scam, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Couldn't analyze</Text>
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 4 }}>{errorMsg}</Text>
          <Pressable
            onPress={() => scanItem(id, text, params.category ?? "AUTO")}
            style={[styles.retryBtn, { backgroundColor: colors.muted }]}
          >
            <Feather name="refresh-cw" size={14} color={colors.foreground} />
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Retry</Text>
          </Pressable>
        </View>
      )}

      {!verdictMeta && !loading && !errorMsg && result && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <StatusBadge status={result.status} confidence={result.confidence} size="lg" />
        </View>
      )}

      {params.sender && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>From</Text>
          <Text style={[styles.sender, { color: colors.foreground }]}>{params.sender}</Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Message</Text>
        <View style={{ marginTop: spacing.sm }}>
          <HighlightedText
            text={text}
            highlights={result?.highlights ?? []}
            color={colors.foreground}
            hiBg={colors.scamBg}
            hiFg={colors.scam}
          />
        </View>
      </View>

      {result && result.reasons.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Why we flagged this</Text>
          <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
            {result.reasons.map((r, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.scam, marginTop: 9 }} />
                <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 }}>
                  {r}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {result && result.urls.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Links</Text>
          <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
            {result.urls.map((u, i) => {
              const meta = u.verdict === "MALICIOUS"
                ? { bg: colors.scamBg, fg: colors.scam, label: "Malicious" }
                : u.verdict === "SAFE"
                ? { bg: colors.safeBg, fg: colors.safe, label: "Safe" }
                : { bg: colors.muted, fg: colors.mutedForeground, label: "Unknown" };
              return (
                <View key={i} style={styles.linkRow}>
                  <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13 }} numberOfLines={1}>
                    {u.url}
                  </Text>
                  <View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: meta.bg }}>
                    <Text style={{ color: meta.fg, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>{meta.label}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {result && isThreat && (
        <View style={{ gap: spacing.sm }}>
          <Pressable
            onPress={handleBlock}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: pressed ? colors.scam + "dd" : colors.scam, opacity: isBlocked ? 0.6 : 1 },
            ]}
          >
            <Feather name={isBlocked ? "check" : "slash"} size={16} color="#fff" />
            <Text style={styles.primaryBtnText}>
              {isBlocked ? "Blocked in Satark" : `Block ${params.sender ?? "sender"}`}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleCopy}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { backgroundColor: pressed ? colors.muted : colors.card },
            ]}
          >
            <Feather name="copy" size={16} color={colors.foreground} />
            <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>Copy sender</Text>
          </Pressable>

          <Text style={[styles.label, { color: colors.mutedForeground, marginTop: spacing.md, paddingHorizontal: 4 }]}>
            Report this scam
          </Text>
          <View style={[styles.card, { backgroundColor: colors.card, padding: 0 }]}>
            {REPORT_TARGETS.map((t, i) => (
              <Pressable
                key={t.id}
                onPress={() => openReport(t.url)}
                style={({ pressed }) => [
                  styles.reportRow,
                  i < REPORT_TARGETS.length - 1 && {
                    borderBottomColor: colors.separator,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  },
                  pressed && { backgroundColor: colors.muted },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>{t.label}</Text>
                  <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 }}>{t.desc}</Text>
                </View>
                <Feather name="external-link" size={15} color={colors.mutedForeground} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, borderRadius: 16 },
  label: { fontFamily: "Inter_500Medium", fontSize: 12, letterSpacing: 0.3, textTransform: "uppercase" },
  sender: { fontFamily: "Inter_600SemiBold", fontSize: 17, marginTop: 4, letterSpacing: -0.2 },
  verdictHero: { padding: spacing.xl, borderRadius: 20 },
  verdictHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  verdictDot: { width: 8, height: 8, borderRadius: 4 },
  verdictLabel: { fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: -0.3, flex: 1 },
  verdictConfidence: { fontFamily: "Inter_500Medium", fontSize: 12 },
  verdictDesc: { fontFamily: "Inter_400Regular", fontSize: 14, marginTop: 8, lineHeight: 20 },
  verdictMeta: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 8 },
  retryBtn: {
    marginTop: spacing.md, flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, alignSelf: "flex-start",
  },
  linkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  primaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, borderRadius: 14,
  },
  primaryBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  secondaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 13, borderRadius: 14,
  },
  secondaryBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  reportRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingVertical: 14 },
});
