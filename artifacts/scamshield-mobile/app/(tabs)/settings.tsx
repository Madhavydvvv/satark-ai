import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useAuth } from "@/contexts/AuthContext";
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
  const { permissions, setPermissions, liveMode } = useScans();
  const { pref: themePref, setPref: setThemePref } = useThemePref();
  const { user, signOut, setEmail } = useAuth();
  const [requesting, setRequesting] = useState(false);
  const [bgOn, setBgOn] = useState(false);
  const [emailDraft, setEmailDraft] = useState(user?.email ?? "");
  const [savingEmail, setSavingEmail] = useState(false);

  useEffect(() => {
    setEmailDraft(user?.email ?? "");
  }, [user?.email]);

  const saveEmail = async () => {
    const v = emailDraft.trim();
    setSavingEmail(true);
    try {
      await setEmail(v.length === 0 ? null : v);
      Alert.alert("Saved", v ? `Linked email: ${v}` : "Email removed.");
    } catch (err) {
      Alert.alert("Could not save", err instanceof Error ? err.message : "Try again.");
    } finally {
      setSavingEmail(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert("Sign out?", "You'll need to verify your number again to sign back in.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => { void signOut(); } },
    ]);
  };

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

        <Text style={[styles.section, { color: colors.mutedForeground, marginTop: spacing.lg }]}>Account</Text>
        <View style={[styles.card, { backgroundColor: colors.card, paddingVertical: 4 }]}>
          <View style={[styles.acctRow, { borderBottomColor: colors.separator }]}>
            <View style={[styles.rowIcon, { backgroundColor: colors.accent }]}>
              <Feather name="phone" size={15} color={colors.foreground} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.foreground }]}>Mobile</Text>
              <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{user?.phone ?? "—"}</Text>
            </View>
          </View>

          <View style={styles.emailWrap}>
            <View style={styles.acctRow}>
              <View style={[styles.rowIcon, { backgroundColor: colors.accent }]}>
                <Feather name="mail" size={15} color={colors.foreground} />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowLabel, { color: colors.foreground }]}>Linked email</Text>
                <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>
                  Used to scan forwarded emails for scams
                </Text>
              </View>
            </View>
            <View style={[styles.emailInputRow, { borderColor: colors.separator }]}>
              <TextInput
                value={emailDraft}
                onChangeText={setEmailDraft}
                placeholder="you@example.com"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={[styles.emailInput, { color: colors.foreground }]}
              />
              <Pressable
                onPress={saveEmail}
                disabled={savingEmail || emailDraft.trim() === (user?.email ?? "")}
                style={({ pressed }) => [
                  styles.emailSave,
                  {
                    backgroundColor: colors.foreground,
                    opacity: pressed || savingEmail || emailDraft.trim() === (user?.email ?? "") ? 0.55 : 1,
                  },
                ]}
              >
                <Text style={[styles.emailSaveText, { color: colors.background }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Pressable
          onPress={confirmSignOut}
          style={({ pressed }) => [
            styles.signOut,
            { backgroundColor: pressed ? colors.muted : colors.card },
          ]}
        >
          <Feather name="log-out" size={15} color={colors.scam} />
          <Text style={[styles.signOutText, { color: colors.scam }]}>Sign out</Text>
        </Pressable>

        <Text style={[styles.section, { color: colors.mutedForeground, marginTop: spacing.xl }]}>Protection</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {PERMS.map((p, i) => (
            <SettingRow key={p.label} row={p} last={i === PERMS.length - 1} />
          ))}
        </View>

        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          {isAndroid
            ? liveMode
              ? "Live mode active — Satark is reading your real SMS inbox and call log on this device."
              : deviceLogsAvailable
              ? "Grant SMS and Call permissions above to switch from sample data to your real inbox."
              : "Native SMS/Call modules aren't included in Expo Go. Install the Android dev client to enable live scanning."
            : "iOS doesn't allow apps to read SMS or call logs. The lists you see are sample data so you can preview the protection."}
        </Text>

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

        <Text style={[styles.aboutLine, { color: colors.mutedForeground }]}>
          Satark AI · v1.0
        </Text>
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
  note: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: spacing.md, paddingHorizontal: 4, lineHeight: 18 },
  aboutLine: { fontFamily: "Inter_400Regular", fontSize: 12, textAlign: "center", marginTop: spacing.xl },
  acctRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 12 },
  emailWrap: { paddingBottom: 12 },
  emailInputRow: { flexDirection: "row", alignItems: "center", borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingLeft: 12, paddingRight: 4, paddingVertical: 4, marginTop: 4, marginLeft: 44 },
  emailInput: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 14, paddingVertical: 8 },
  emailSave: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9 },
  emailSaveText: { fontFamily: "Inter_700Bold", fontSize: 12, letterSpacing: -0.1 },
  signOut: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: spacing.md, paddingVertical: 13, borderRadius: 14 },
  signOutText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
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
