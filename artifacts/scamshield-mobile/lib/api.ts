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

