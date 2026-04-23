import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useScans } from "@/contexts/ScansContext";
import { useColors } from "@/hooks/useColors";
import {
  disableBackgroundScan,
  enableBackgroundScan,
  isBackgroundScanRegistered,
} from "@/lib/backgroundScan";
import { deviceLogsAvailable, requestPermissions } from "@/lib/deviceLogs";
import { loadBgEnabled, setBgEnabled } from "@/lib/storage";
import { useEffect } from "react";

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
    <View style={[styles.row, !last && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      <View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}>
        <Feather name={row.icon} size={16} color={colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: colors.foreground }]}>{row.label}</Text>
        <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{row.desc}</Text>
      </View>
      <Switch
        value={row.value}
        disabled={row.disabled}
        onValueChange={row.onChange}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { permissions, setPermissions, refreshItems, liveMode } = useScans();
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
        "Live SMS/Call scanning requires the dev client / production APK build (the SMS and Call Log native modules aren't included in Expo Go).",
      );
      return;
    }
    if (permissions[kind]) {
      Alert.alert(
        "Revoke permission",
        "Long-press the app icon → App info → Permissions to revoke.",
      );
      return;
    }
    setRequesting(true);
    const granted = await requestPermissions();
    setPermissions(granted);
    setRequesting(false);
    if (!granted.sms && !granted.calls) {
      Alert.alert("Permissions denied", "Without these, Satark AI can't auto-scan your inbox.");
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
      label: "Background auto-scan",
      desc: isAndroid ? "Scan new SMS every ~15 min, notify on threats" : "Android only",
      value: bgOn,
      disabled: !isAndroid,
      onChange: handleBgToggle,
    },
    {
      icon: "credit-card",
      label: "Monitor UPI requests",
      desc: "Warn before approving collect requests",
      value: true,
      disabled: true,
    },
  ];

  return (
    <Background>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 100 : 96),
          paddingHorizontal: 20,
        }}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PROTECTION</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {PERMS.map((p, i) => (
            <SettingRow key={p.label} row={p} last={i === PERMS.length - 1} />
          ))}
        </View>

        <Pressable
          onPress={refreshItems}
          style={({ pressed }) => [
            styles.refreshBtn,
            {
              backgroundColor: pressed ? colors.muted : colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Feather name="refresh-cw" size={14} color={colors.primary} />
          <Text style={[styles.refreshText, { color: colors.primary }]}>
            Re-scan inbox now
          </Text>
        </Pressable>

        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          {isAndroid
            ? liveMode
              ? "Live mode active — Satark AI is reading your real SMS inbox and call log on this device."
              : deviceLogsAvailable
              ? "Grant SMS and Call permissions above to switch from sample data to your real inbox."
              : "Native SMS/Call modules aren't included in Expo Go. Install the Android dev client / APK build to enable live scanning."
            : "iOS doesn't allow apps to read SMS or call logs. The lists you see are sample data so you can preview the protection."}
        </Text>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 22 }]}>ABOUT</Text>
        <View style={[styles.aboutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.aboutTitle, { color: colors.foreground }]}>Satark AI</Text>
          <Text style={[styles.aboutBody, { color: colors.mutedForeground }]}>
            Detection by Gemini · Link checks by Google Safe Browsing · Built for India scam-prevention
          </Text>
        </View>
      </ScrollView>
    </Background>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    letterSpacing: -0.4,
    marginBottom: 18,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  card: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  rowDesc: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 1 },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  refreshText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  note: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 10,
    paddingHorizontal: 4,
    lineHeight: 17,
  },
  aboutCard: { borderRadius: 18, borderWidth: 1, padding: 16 },
  aboutTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  aboutBody: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4, lineHeight: 17 },
});
