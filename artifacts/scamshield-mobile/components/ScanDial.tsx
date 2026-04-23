import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

const SIZE = 260;
const STROKE = 12;
const RADIUS = SIZE / 2 - STROKE - 18;
const TICKS = 60;
const MAJOR_EVERY = 10;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  progress: number; // 0..1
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
      duration: 600,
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
        Animated.timing(pulse, { toValue: 1.06, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanning, pulse]);

  const dashOffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const verdictColor = threats === 0
    ? colors.safe
    : threats <= 2
    ? colors.suspicious
    : colors.scam;

  const ticks = useMemo(() => {
    const arr: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    for (let i = 0; i < TICKS; i++) {
      const angle = (i / TICKS) * 2 * Math.PI - Math.PI / 2;
      const major = i % MAJOR_EVERY === 0;
      const inner = RADIUS - (major ? 14 : 8);
      const outer = RADIUS - 2;
      arr.push({
        x1: cx + Math.cos(angle) * inner,
        y1: cy + Math.sin(angle) * inner,
        x2: cx + Math.cos(angle) * outer,
        y2: cy + Math.sin(angle) * outer,
        major,
      });
    }
    return arr;
  }, []);

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE}>
        <G>
          {ticks.map((t, i) => (
            <Line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? colors.mutedForeground : colors.track}
              strokeWidth={t.major ? 2 : 1}
              strokeLinecap="round"
            />
          ))}
        </G>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS - 24}
          stroke={colors.track}
          strokeWidth={STROKE}
          fill="none"
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS - 24}
          stroke={verdictColor}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90, ${SIZE / 2}, ${SIZE / 2})`}
        />
      </Svg>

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
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={[styles.iconRing, { borderColor: verdictColor + "33" }]}>
              <Feather
                name={scanning ? "loader" : threats > 0 ? "alert-octagon" : "shield"}
                size={36}
                color={verdictColor}
              />
            </View>
          </Pressable>
        </Animated.View>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          {scanning ? "Scanning…" : "Tap to Scan"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  center: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  button: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  iconRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  label: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 8,
  },
});
