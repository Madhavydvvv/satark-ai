import { StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function Background({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return <View style={[styles.wrap, { backgroundColor: colors.background }]}>{children}</View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
});
