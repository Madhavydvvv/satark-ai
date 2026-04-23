import { Feather } from "@expo/vector-icons";
import { Platform, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background } from "@/components/Background";
import { useColors } from "@/hooks/useColors";

type Row = {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  desc: string;
  defaultOn?: boolean;
  disabled?: boolean;
};

const PERMS: Row[] = [
  { icon: "message-square", label: "Read SMS", desc: "Scan inbox for fraud (Android only)", defaultOn: true, disabled: true },
  { icon: "phone", label: "Read call log", desc: "Flag suspicious incoming numbers", defaultOn: true, disabled: true },
  { icon: "credit-card", label: "Monitor UPI requests", desc: "Warn before approving collect requests", defaultOn: true, disabled: true },
  { icon: "bell", label: "Real-time notifications", desc: "Pop a warning when a scam is detected", defaultOn: true, disabled: true },
  { icon: "share-2", label: "Share-to-scan", desc: "Share text from any app into ScamShield", defaultOn: true, disabled: true },
];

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
      <Switch value={row.defaultOn ?? false} disabled={row.disabled} />
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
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
        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          Demo build — real device permissions are not requested. The lists you see are sample data so iOS users can preview the protection.
        </Text>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 22 }]}>ABOUT</Text>
        <View style={[styles.aboutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.aboutTitle, { color: colors.foreground }]}>ScamShield Mobile</Text>
          <Text style={[styles.aboutBody, { color: colors.mutedForeground }]}>
            Detection by Gemini · Link checks by Google Safe Browsing · Built for the hackathon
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
