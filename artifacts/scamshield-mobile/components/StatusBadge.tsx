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

  if (loading) {
    return (
      <View
        style={[
          styles.badge,
          size === "lg" && styles.badgeLg,
          { backgroundColor: colors.muted, borderColor: colors.border },
        ]}
      >
        <ActivityIndicator size="small" color={colors.mutedForeground} />
        <Text style={[styles.text, size === "lg" && styles.textLg, { color: colors.mutedForeground }]}>
          Scanning…
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.badge,
          size === "lg" && styles.badgeLg,
          { backgroundColor: colors.muted, borderColor: colors.border },
        ]}
      >
        <Feather name="alert-triangle" size={size === "lg" ? 16 : 12} color={colors.mutedForeground} />
        <Text style={[styles.text, size === "lg" && styles.textLg, { color: colors.mutedForeground }]}>
          Retry
        </Text>
      </View>
    );
  }

  if (!status) {
    return (
      <View
        style={[
          styles.badge,
          size === "lg" && styles.badgeLg,
          { backgroundColor: colors.muted, borderColor: colors.border },
        ]}
      >
        <Feather name="circle" size={size === "lg" ? 16 : 12} color={colors.mutedForeground} />
        <Text style={[styles.text, size === "lg" && styles.textLg, { color: colors.mutedForeground }]}>
          Not scanned
        </Text>
      </View>
    );
  }

  const meta = {
    SAFE: { bg: colors.safeBg, fg: colors.safe, icon: "shield" as const, label: "Safe" },
    SUSPICIOUS: { bg: colors.suspiciousBg, fg: colors.suspicious, icon: "alert-circle" as const, label: "Suspicious" },
    SCAM: { bg: colors.scamBg, fg: colors.scam, icon: "alert-octagon" as const, label: "Scam" },
  }[status];

  return (
    <View
      style={[
        styles.badge,
        size === "lg" && styles.badgeLg,
        { backgroundColor: meta.bg, borderColor: meta.fg + "33" },
      ]}
    >
      <Feather name={meta.icon} size={size === "lg" ? 18 : 12} color={meta.fg} />
      <Text style={[styles.text, size === "lg" && styles.textLg, { color: meta.fg }]}>
        {meta.label}
        {typeof confidence === "number" && size === "lg" ? ` · ${confidence}` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  badgeLg: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  text: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  textLg: {
    fontSize: 14,
  },
});
