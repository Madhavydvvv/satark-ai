import { Feather } from "@expo/vector-icons";
import { AudioModule, RecordingPresets, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { analyzeVoice, type VoiceAnalyzeResult } from "@/lib/api";

async function uriToBase64(uri: string): Promise<string> {
  if (Platform.OS === "web") {
    const resp = await fetch(uri);
    const blob = await resp.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? "");
        const comma = result.indexOf(",");
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = () => reject(reader.error ?? new Error("Read failed"));
      reader.readAsDataURL(blob);
    });
  }
  const FS = await import("expo-file-system/legacy");
  return FS.readAsStringAsync(uri, { encoding: FS.EncodingType.Base64 });
}

export default function VoiceScreen() {
  const colors = useColors();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VoiceAnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const status = await AudioModule.requestRecordingPermissionsAsync();
        if (!status.granted) {
          Alert.alert("Microphone needed", "Allow microphone access to record and analyze a call.");
        }
      } catch {
        /* noop */
      }
    })();
  }, []);

  const start = async () => {
    setError(null);
    setResult(null);
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start recording");
    }
  };

  const stopAndAnalyze = async () => {
    try {
      setBusy(true);
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error("No recording captured");
      const base64 = await uriToBase64(uri);
      const mime = Platform.OS === "web" ? "audio/webm" : "audio/m4a";
      const r = await analyzeVoice(base64, mime);
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Voice analysis failed");
    } finally {
      setBusy(false);
    }
  };

  const recording = state.isRecording;
  const meta = result?.status === "SCAM"
    ? { bg: colors.scamBg, fg: colors.scam, label: "Scam call" }
    : result?.status === "SUSPICIOUS"
    ? { bg: "#fef3c7", fg: "#d97706", label: "Suspicious" }
    : result
    ? { bg: colors.safeBg, fg: colors.safe, label: "Looks safe" }
    : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <View style={{ alignItems: "center", paddingTop: 8 }}>
        <Text style={[styles.title, { color: colors.foreground }]}>Voice Scam Check</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          Record a suspicious call and Satark AI will transcribe & analyze it.
        </Text>
      </View>

      <View style={{ alignItems: "center", paddingVertical: 22 }}>
        <Pressable
          onPress={recording ? stopAndAnalyze : start}
          disabled={busy}
          style={({ pressed }) => [
            styles.recBtn,
            {
              backgroundColor: recording ? colors.scam : colors.primary,
              opacity: busy ? 0.6 : pressed ? 0.85 : 1,
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Feather name={recording ? "square" : "mic"} size={36} color="#fff" />
          )}
        </Pressable>
        <Text style={[styles.recHint, { color: colors.mutedForeground }]}>
          {busy ? "Analyzing audio…" : recording ? "Tap to stop & analyze" : "Tap to start recording"}
        </Text>
        {recording && (
          <Text style={[styles.timer, { color: colors.foreground }]}>
            {Math.floor((state.durationMillis ?? 0) / 1000)}s
          </Text>
        )}
      </View>

      {error && (
        <View style={[styles.card, { backgroundColor: colors.scamBg, borderColor: colors.scam + "33" }]}>
          <Text style={{ color: colors.scam, fontFamily: "Inter_500Medium", fontSize: 13 }}>{error}</Text>
        </View>
      )}

      {result && (
        <>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, gap: 8 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {meta && (
                <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: meta.bg }}>
                  <Text style={{ color: meta.fg, fontFamily: "Inter_700Bold", fontSize: 12 }}>{meta.label}</Text>
                </View>
              )}
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 12 }}>
                {result.confidence}% confident
              </Text>
            </View>
            {result.reasons.length > 0 && (
              <View style={{ gap: 6, marginTop: 4 }}>
                {result.reasons.map((r, i) => (
                  <View key={i} style={{ flexDirection: "row", gap: 6 }}>
                    <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: meta?.fg ?? colors.foreground, marginTop: 7 }} />
                    <Text style={{ flex: 1, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 }}>{r}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {result.transcript ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>Transcript</Text>
              <Text style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 20, marginTop: 6 }}>
                {result.transcript}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: "Inter_700Bold", fontSize: 22 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 6, textAlign: "center", maxWidth: 280, lineHeight: 19 },
  recBtn: { width: 110, height: 110, borderRadius: 55, alignItems: "center", justifyContent: "center", elevation: 6, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  recHint: { fontFamily: "Inter_500Medium", fontSize: 13, marginTop: 16 },
  timer: { fontFamily: "Inter_700Bold", fontSize: 24, marginTop: 6 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 11, letterSpacing: 0.6 },
});
