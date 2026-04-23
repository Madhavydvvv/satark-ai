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

export type GmailScanItem = {
  id: string;
  from: string;
  subject: string;
  snippet: string;
  date: number;
  status: AnalyzeStatus;
  confidence: number;
  language: "en" | "hi" | "hinglish";
  category: AnalyzeResult["category"];
  reasons: string[];
  highlights: string[];
  urls: AnalyzeUrl[];
};

export type ForwardedItem = {
  id: string;
  from: string;
  subject: string;
  receivedAt: number;
  status: AnalyzeStatus;
  confidence: number;
  reasons: string[];
  highlights: string[];
  urls: AnalyzeUrl[];
  preview: string;
};

export async function syncGmail(): Promise<{ messages: GmailScanItem[]; note?: string }> {
  const resp = await fetch(`${API_BASE}/email/sync`);
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `Gmail sync failed (${resp.status})`);
  return data;
}

const FORWARD_SECRET = process.env.EXPO_PUBLIC_INBOUND_WEBHOOK_SECRET ?? "";

export async function listForwarded(): Promise<{ messages: ForwardedItem[] }> {
  const resp = await fetch(`${API_BASE}/email/forwarded`, {
    headers: FORWARD_SECRET ? { "x-satark-secret": FORWARD_SECRET } : {},
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `List failed (${resp.status})`);
  return data;
}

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

