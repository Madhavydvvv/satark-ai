import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { AnalyzeStatus } from "@/lib/api";

type Props = {
  status?: AnalyzeStatus;
  loading?: boolean;
  error?: boolean;
  confidence?: number;
  size?: "sm" | "md" | "lg";
};

export function StatusBadge({ status, loading, error, confidence, size = "sm" }: Props) {
  const colors = useColors();
  const lg = size === "lg";

  if (loading) {
    return (
      <View style={[styles.badge, lg && styles.badgeLg, { backgroundColor: colors.muted }]}>
        <ActivityIndicator size="small" color={colors.mutedForeground} />
        <Text style={[styles.text, lg && styles.textLg, { color: colors.mutedForeground }]}>Scanning</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.badge, lg && styles.badgeLg, { backgroundColor: colors.muted }]}>
        <Feather name="alert-triangle" size={lg ? 14 : 11} color={colors.mutedForeground} />
        <Text style={[styles.text, lg && styles.textLg, { color: colors.mutedForeground }]}>Retry</Text>
      </View>
    );
  }

  if (!status) {
    return (
      <View style={[styles.badge, lg && styles.badgeLg, { backgroundColor: colors.muted }]}>
        <Text style={[styles.text, lg && styles.textLg, { color: colors.mutedForeground }]}>Pending</Text>
      </View>
    );
  }

  const meta = {
    SAFE: { bg: colors.safeBg, fg: colors.safe, label: "Safe" },
    SUSPICIOUS: { bg: colors.suspiciousBg, fg: colors.suspicious, label: "Suspicious" },
    SCAM: { bg: colors.scamBg, fg: colors.scam, label: "Scam" },
  }[status];

  return (
    <View style={[styles.badge, lg && styles.badgeLg, { backgroundColor: meta.bg }]}>
      <View style={[styles.dot, { backgroundColor: meta.fg, width: lg ? 7 : 6, height: lg ? 7 : 6, borderRadius: lg ? 3.5 : 3 }]} />
      <Text style={[styles.text, lg && styles.textLg, { color: meta.fg }]}>
        {meta.label}
        {typeof confidence === "number" && lg ? ` · ${confidence}` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeLg: { paddingHorizontal: 12, paddingVertical: 6, gap: 7 },
  text: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: -0.1 },
  textLg: { fontSize: 14 },
  dot: {},
});
