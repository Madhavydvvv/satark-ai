import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useScans } from "@/contexts/ScansContext";
import { useThemePref, type ThemePref } from "@/contexts/ThemeContext";
import { useColors } from "@/hooks/useColors";
import { spacing, type } from "@/constants/theme";
import {
  disableBackgroundScan,
  enableBackgroundScan,
  isBackgroundScanRegistered,
} from "@/lib/backgroundScan";
import { deviceLogsAvailable, requestPermissions } from "@/lib/deviceLogs";
import { loadBgEnabled, setBgEnabled } from "@/lib/storage";

type Row = {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  desc: string;
  value: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
};

function SettingRow({ row, last }: { row: Row; last: boolean }) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.row,
        !last && { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.accent }]}>
        <Feather name={row.icon} size={15} color={colors.foreground} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: colors.foreground }]}>{row.label}</Text>
        <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{row.desc}</Text>
      </View>
      <Switch
        value={row.value}
        disabled={row.disabled}
        onValueChange={row.onChange}
        trackColor={{ true: "#34c759", false: colors.border }}
        thumbColor="#ffffff"
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

const THEME_OPTIONS: { key: ThemePref; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "system", label: "System", icon: "smartphone" },
  { key: "light", label: "Light", icon: "sun" },
  { key: "dark", label: "Dark", icon: "moon" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { permissions, setPermissions, refreshItems, liveMode } = useScans();
  const { pref: themePref, setPref: setThemePref } = useThemePref();
  const [requesting, setRequesting] = useState(false);
  const [bgOn, setBgOn] = useState(false);

  const isAndroid = Platform.OS === "android";

  useEffect(() => {
    (async () => {
      const stored = await loadBgEnabled();
      const registered = await isBackgroundScanRegistered();
      setBgOn(stored && registered);
    })();
  }, []);

  const handleBgToggle = async (next: boolean) => {
    if (!isAndroid) {
      Alert.alert("Android only", "Background SMS scanning requires Android.");
      return;
    }
    if (next) {
      const ok = await enableBackgroundScan();
      if (ok) {
        await setBgEnabled(true);
        setBgOn(true);
      } else {
        Alert.alert("Couldn't enable", "Make sure SMS permission and notifications are allowed.");
      }
    } else {
      await disableBackgroundScan();
      await setBgEnabled(false);
      setBgOn(false);
    }
  };

  const handleToggle = async (kind: "sms" | "calls") => {
    if (!isAndroid) {
      Alert.alert(
        "Android only",
        "iOS does not allow third-party apps to read SMS or call logs. Install the Android build to enable live scanning.",
      );
      return;
    }
    if (!deviceLogsAvailable) {
      Alert.alert(
        "Native modules required",
        "Live SMS/Call scanning requires the dev client / production APK build.",
      );
      return;
    }
    if (permissions[kind]) {
      Alert.alert("Revoke permission", "Long-press the app icon → App info → Permissions to revoke.");
      return;
    }
    setRequesting(true);
    const granted = await requestPermissions();
    setPermissions(granted);
    setRequesting(false);
    if (!granted.sms && !granted.calls) {
      Alert.alert("Permissions denied", "Without these, Satark can't auto-scan your inbox.");
    }
  };

  const PERMS: Row[] = [
    {
      icon: "message-square",
      label: "Read SMS inbox",
      desc: isAndroid ? "Auto-scan recent messages for fraud" : "Android only",
      value: permissions.sms,
      disabled: !isAndroid || requesting,
      onChange: () => handleToggle("sms"),
    },
    {
      icon: "phone",
      label: "Read call log",
      desc: isAndroid ? "Flag suspicious incoming numbers" : "Android only",
      value: permissions.calls,
      disabled: !isAndroid || requesting,
      onChange: () => handleToggle("calls"),
    },
    {
      icon: "refresh-cw",
      label: "Background scan",
      desc: isAndroid ? "Scan every 15 min, notify on threats" : "Android only",
      value: bgOn,
      disabled: !isAndroid,
      onChange: handleBgToggle,
    },
    {
      icon: "credit-card",
      label: "UPI request monitor",
      desc: "Warn before approving collect requests",
      value: true,
      disabled: true,
    },
  ];

  return (
    <Background>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + (Platform.OS === "web" ? 64 : 12),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 110),
          paddingHorizontal: spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[type.largeTitle, { color: colors.foreground }]}>Settings</Text>

        <Text style={[styles.section, { color: colors.mutedForeground, marginTop: spacing.lg }]}>Protection</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {PERMS.map((p, i) => (
            <SettingRow key={p.label} row={p} last={i === PERMS.length - 1} />
          ))}
        </View>

        <Pressable
          onPress={refreshItems}
          style={({ pressed }) => [
            styles.refreshBtn,
            { backgroundColor: pressed ? colors.muted : colors.card },
          ]}
        >
          <Feather name="refresh-cw" size={15} color={colors.foreground} />
          <Text style={[styles.refreshText, { color: colors.foreground }]}>Re-scan inbox now</Text>
        </Pressable>

        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          {isAndroid
            ? liveMode
              ? "Live mode active — Satark is reading your real SMS inbox and call log on this device."
              : deviceLogsAvailable
              ? "Grant SMS and Call permissions above to switch from sample data to your real inbox."
              : "Native SMS/Call modules aren't included in Expo Go. Install the Android dev client to enable live scanning."
            : "iOS doesn't allow apps to read SMS or call logs. The lists you see are sample data so you can preview the protection."}
        </Text>

        <Text style={[styles.section, { color: colors.mutedForeground, marginTop: spacing.xl }]}>About</Text>
        <View style={[styles.aboutCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.aboutTitle, { color: colors.foreground }]}>Satark AI</Text>
          <Text style={[styles.aboutBody, { color: colors.mutedForeground }]}>
            Detection by Gemini · Link checks by Google Safe Browsing · Built for India scam-prevention.
          </Text>
          <Text style={[styles.aboutVersion, { color: colors.mutedForeground }]}>Version 1.0</Text>
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground, marginTop: spacing.xl }]}>Appearance</Text>
        <View style={[styles.themeRow, { backgroundColor: colors.muted }]}>
          {THEME_OPTIONS.map((opt) => {
            const active = themePref === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setThemePref(opt.key)}
                style={[
                  styles.themeChip,
                  active && { backgroundColor: colors.card },
                  active && {
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  },
                ]}
              >
                <Feather
                  name={opt.icon}
                  size={15}
                  color={active ? colors.foreground : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.themeChipText,
                    { color: active ? colors.foreground : colors.mutedForeground },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </Background>
  );
}

const styles = StyleSheet.create({
  section: { fontFamily: "Inter_500Medium", fontSize: 13, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: spacing.sm, paddingHorizontal: 4 },
  card: { borderRadius: 16, overflow: "hidden", paddingHorizontal: spacing.lg },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 12 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowLabel: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.2 },
  rowDesc: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 1 },
  refreshBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    marginTop: spacing.md, paddingVertical: 13, borderRadius: 14,
  },
  refreshText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  note: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: spacing.md, paddingHorizontal: 4, lineHeight: 18 },
  aboutCard: { borderRadius: 16, padding: spacing.lg, gap: 4 },
  aboutTitle: { fontFamily: "Inter_700Bold", fontSize: 17, letterSpacing: -0.3 },
  aboutBody: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 4, lineHeight: 18 },
  aboutVersion: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 8 },
  themeRow: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  themeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  themeChipText: { fontFamily: "Inter_600SemiBold", fontSize: 13, letterSpacing: -0.1 },
});
