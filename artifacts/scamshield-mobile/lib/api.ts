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
  if (!resp.ok) {
    const err = new Error(data?.error ?? `Gmail sync failed (${resp.status})`) as Error & { status?: number };
    err.status = resp.status;
    throw err;
  }
  return data;
}

export type GoogleStatus = { connected: boolean; configured: boolean; email?: string; redirectUri?: string };

export async function getGoogleStatus(): Promise<GoogleStatus> {
  const resp = await fetch(`${API_BASE}/google/status`);
  return (await resp.json()) as GoogleStatus;
}

export function getGoogleAuthUrl(): string {
  return `${API_BASE}/google/auth`;
}

export async function disconnectGoogle(): Promise<void> {
  await fetch(`${API_BASE}/google/disconnect`, { method: "POST" });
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

export type AuthUser = { id: string; phone: string; email: string | null };

export async function loginStart(phone: string): Promise<{ phone: string }> {
  const resp = await fetch(`${API_BASE}/auth/otp/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `Failed to send OTP (${resp.status})`);
  return data;
}

export async function loginVerify(phone: string, code: string): Promise<{ token: string; user: AuthUser }> {
  const resp = await fetch(`${API_BASE}/auth/otp/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, code }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `Verification failed (${resp.status})`);
  return data;
}

export async function authMe(token: string): Promise<AuthUser> {
  const resp = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `Auth check failed (${resp.status})`);
  return data.user as AuthUser;
}

export async function logout(token: string): Promise<void> {
  await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function setLinkedEmail(token: string, email: string | null): Promise<AuthUser> {
  const resp = await fetch(`${API_BASE}/auth/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ email: email ?? "" }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error ?? `Failed to update email (${resp.status})`);
  return data.user as AuthUser;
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

