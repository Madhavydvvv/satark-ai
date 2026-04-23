import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

type Source = "SMS" | "CALL" | "UPI" | "EMAIL";

const META: Record<Source, { bg: string; fg: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  SMS: { bg: "#ede9fe", fg: "#7c3aed", icon: "message-circle" },
  CALL: { bg: "#dcfce7", fg: "#16a34a", icon: "phone" },
  UPI: { bg: "#fee2e2", fg: "#dc2626", icon: "credit-card" },
  EMAIL: { bg: "#dbeafe", fg: "#2563eb", icon: "mail" },
};

export function SourceIcon({ source, size = 40 }: { source: Source; size?: number }) {
  const meta = META[source];
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: meta.bg,
        },
      ]}
    >
      <Feather name={meta.icon} size={Math.round(size * 0.45)} color={meta.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
});
