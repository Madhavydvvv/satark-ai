import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

const SIZE = 240;
const STROKE = 10;
const RADIUS = SIZE / 2 - STROKE - 6;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  progress: number;
  scanning: boolean;
  threats: number;
  onPress: () => void;
};

export function ScanDial({ progress, scanning, threats, onPress }: Props) {
  const colors = useColors();
  const circumference = 2 * Math.PI * RADIUS;
  const animated = useRef(new Animated.Value(progress)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(animated, {
      toValue: progress,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, animated]);

  useEffect(() => {
    if (!scanning) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanning, pulse]);

  const dashOffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const verdictColor = threats === 0 ? colors.safe : threats <= 2 ? colors.suspicious : colors.scam;

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  return (
    <View style={styles.outer}>
      <View style={styles.dial}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={colors.track} strokeWidth={STROKE} fill="none" />
          <AnimatedCircle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={verdictColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90, ${SIZE / 2}, ${SIZE / 2})`}
          />
        </Svg>

        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View style={styles.center} pointerEvents="box-none">
            <Animated.View style={{ transform: [{ scale: pulse }] }}>
              <Pressable
                onPress={handlePress}
                disabled={scanning}
                testID="dial-scan"
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: colors.card,
                    opacity: pressed ? 0.92 : 1,
                    shadowColor: "#000",
                  },
                ]}
              >
                <Feather
                  name={scanning ? "loader" : threats > 0 ? "alert-octagon" : "shield"}
                  size={42}
                  color={verdictColor}
                />
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </View>

      <Text style={[styles.label, { color: colors.mutedForeground }]}>
        {scanning ? "Scanning" : "Tap to scan"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { alignItems: "center", alignSelf: "center" },
  dial: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  button: {
    width: 132,
    height: 132,
    borderRadius: 66,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  label: { fontFamily: "Inter_500Medium", fontSize: 13, letterSpacing: 0.2, marginTop: 14 },
});
