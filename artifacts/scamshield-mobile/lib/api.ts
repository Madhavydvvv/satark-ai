export type AnalyzeStatus = "SAFE" | "SUSPICIOUS" | "SCAM";

export type AnalyzeUrl = {
  url: string;
  verdict: "SAFE" | "MALICIOUS" | "UNKNOWN";
  threatType?: string;
};

export type AnalyzeResult = {
  status: AnalyzeStatus;
  confidence: number;
  language: "en" | "hi" | "hinglish";
  category: "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER";
  reasons: string[];
  highlights: string[];
  urls: AnalyzeUrl[];
};

const DOMAIN = process.env.EXPO_PUBLIC_DOMAIN;
const API_BASE = DOMAIN ? `https://${DOMAIN}/api` : "/api";

export async function analyze(text: string, category = "AUTO"): Promise<AnalyzeResult> {
  const resp = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, category }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error ?? `Analyze failed (${resp.status})`);
  }
  return data as AnalyzeResult;
}

export type VoiceAnalyzeResult = AnalyzeResult & { transcript: string };

export async function analyzeVoice(audioBase64: string, mimeType = "audio/m4a"): Promise<VoiceAnalyzeResult> {
  const resp = await fetch(`${API_BASE}/voice-analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audioBase64, mimeType }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error ?? `Voice analyze failed (${resp.status})`);
  }
  return data as VoiceAnalyzeResult;
}
