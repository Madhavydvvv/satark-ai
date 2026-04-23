import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { useScheme } from "@/contexts/ThemeContext";

type Source = "SMS" | "CALL" | "UPI" | "EMAIL";

const ICONS: Record<Source, React.ComponentProps<typeof Feather>["name"]> = {
  SMS: "message-circle",
  CALL: "phone",
  UPI: "credit-card",
  EMAIL: "mail",
};

const LIGHT: Record<Source, { bg: string; fg: string }> = {
  SMS: { bg: "#eef0f5", fg: "#1c1c1e" },
  CALL: { bg: "#eef0f5", fg: "#1c1c1e" },
  UPI: { bg: "#eef0f5", fg: "#1c1c1e" },
  EMAIL: { bg: "#eef0f5", fg: "#1c1c1e" },
};

const DARK: Record<Source, { bg: string; fg: string }> = {
  SMS: { bg: "#2c2c2e", fg: "#ffffff" },
  CALL: { bg: "#2c2c2e", fg: "#ffffff" },
  UPI: { bg: "#2c2c2e", fg: "#ffffff" },
  EMAIL: { bg: "#2c2c2e", fg: "#ffffff" },
};

export function SourceIcon({ source, size = 40 }: { source: Source; size?: number }) {
  const scheme = useScheme();
  const meta = (scheme === "dark" ? DARK : LIGHT)[source];
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: meta.bg,
        },
      ]}
    >
      <Feather name={ICONS[source]} size={Math.round(size * 0.42)} color={meta.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
});
