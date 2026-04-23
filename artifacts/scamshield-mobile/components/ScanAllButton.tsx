import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

type Props = {
  onPress: () => void;
  loading?: boolean;
  scanned: number;
  total: number;
  threats: number;
};

export function ScanAllButton({ onPress, loading, scanned, total, threats }: Props) {
  const colors = useColors();
  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.info}>
        <Text style={[styles.count, { color: colors.foreground }]}>
          {scanned}/{total} scanned
        </Text>
        {threats > 0 && (
          <View style={[styles.threatPill, { backgroundColor: colors.scamBg, borderColor: colors.scam + "33" }]}>
            <Feather name="alert-octagon" size={12} color={colors.scam} />
            <Text style={[styles.threatText, { color: colors.scam }]}>{threats} threat{threats === 1 ? "" : "s"}</Text>
          </View>
        )}
      </View>
      <Pressable
        onPress={handlePress}
        disabled={loading}
        testID="button-scan-all"
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.primary, opacity: pressed || loading ? 0.85 : 1 },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <Feather name="shield" size={16} color={colors.primaryForeground} />
        )}
        <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
          {loading ? "Scanning…" : "Scan all"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  info: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  count: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  threatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  threatText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
});
