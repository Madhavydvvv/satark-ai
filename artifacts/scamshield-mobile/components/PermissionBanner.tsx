import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function PermissionBanner({ source }: { source: "Messages" | "Calls" | "UPI apps" }) {
  const colors = useColors();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.accent, borderColor: colors.primary + "22" }]}>
      <Feather name="info" size={14} color={colors.accentForeground} />
      <Text style={[styles.text, { color: colors.accentForeground }]} numberOfLines={2}>
        Demo data shown. In production, ScamShield reads recent {source} on your device with your permission.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    lineHeight: 17,
  },
});
