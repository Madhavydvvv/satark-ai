import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { StatusBadge } from "@/components/StatusBadge";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";

function HighlightedText({ text, highlights, color, hiBg, hiFg }: {
  text: string;
  highlights: string[];
  color: string;
  hiBg: string;
  hiFg: string;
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
    <Text style={{ color, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 }}>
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
    if (!scan && text) {
      scanItem(id, text, params.category ?? "AUTO");
    }
  }, [id, text, params.category, scan, scanItem]);

  const result = scan?.result;
  const loading = scan?.loading;
  const errorMsg = scan?.error;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {params.sender && (
        <View>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>From</Text>
          <Text style={[styles.sender, { color: colors.foreground }]}>{params.sender}</Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Verdict</Text>
        {loading && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Analyzing…</Text>
          </View>
        )}
        {errorMsg && (
          <View style={{ paddingVertical: 8 }}>
            <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium" }}>Couldn't analyze</Text>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4 }}>{errorMsg}</Text>
            <Pressable
              onPress={() => scanItem(id, text, params.category ?? "AUTO")}
              style={[styles.retryBtn, { borderColor: colors.border }]}
            >
              <Feather name="refresh-cw" size={14} color={colors.foreground} />
              <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>Retry</Text>
            </Pressable>
          </View>
        )}
        {result && (
          <View style={{ marginTop: 8, gap: 8 }}>
            <StatusBadge status={result.status} confidence={result.confidence} size="lg" />
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }}>
              {result.category} · {result.language === "hi" ? "हिन्दी" : result.language === "hinglish" ? "Hinglish" : "English"}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Original</Text>
        <View style={{ marginTop: 8 }}>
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
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Red flags</Text>
          <View style={{ marginTop: 8, gap: 8 }}>
            {result.reasons.map((r, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.scam, marginTop: 7 }} />
                <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 }}>
                  {r}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {result && result.urls.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Link safety</Text>
          <View style={{ marginTop: 8, gap: 8 }}>
            {result.urls.map((u, i) => {
              const meta = u.verdict === "MALICIOUS"
                ? { bg: colors.scamBg, fg: colors.scam, label: "Malicious" }
                : u.verdict === "SAFE"
                ? { bg: colors.safeBg, fg: colors.safe, label: "Safe" }
                : { bg: colors.muted, fg: colors.mutedForeground, label: "Unknown" };
              return (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 12 }} numberOfLines={1}>
                    {u.url}
                  </Text>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: meta.bg }}>
                    <Text style={{ color: meta.fg, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>{meta.label}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 14, borderWidth: 1 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
  sender: { fontFamily: "Inter_600SemiBold", fontSize: 16, marginTop: 2 },
  retryBtn: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
});
