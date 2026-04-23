import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function Background({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={[colors.backgroundTop, colors.backgroundBottom]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
});
