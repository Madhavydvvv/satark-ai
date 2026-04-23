import { promises as fs } from "fs";
import path from "path";

const CLIENT_ID = process.env["GOOGLE_OAUTH_CLIENT_ID"] ?? "";
const CLIENT_SECRET = process.env["GOOGLE_OAUTH_CLIENT_SECRET"] ?? "";
const REDIRECT_URI = process.env["GOOGLE_OAUTH_REDIRECT_URI"]
  ?? (process.env["REPLIT_DEV_DOMAIN"]
    ? `https://${process.env["REPLIT_DEV_DOMAIN"]}/api/google/callback`
    : "http://localhost:8080/api/google/callback");

const TOKEN_DIR = process.env["GOOGLE_TOKEN_DIR"] ?? path.join(process.cwd(), "data");
const TOKEN_FILE = path.join(TOKEN_DIR, "google-token.json");

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];

export type StoredToken = {
  access_token: string;
  refresh_token: string;
  expiry: number;
  email?: string;
};

export function isConfigured(): boolean {
  return Boolean(CLIENT_ID && CLIENT_SECRET);
}

export function getRedirectUri(): string {
  return REDIRECT_URI;
}

export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES.join(" "),
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(TOKEN_DIR, { recursive: true });
}

async function readStored(): Promise<StoredToken | null> {
  try {
    const raw = await fs.readFile(TOKEN_FILE, "utf-8");
    return JSON.parse(raw) as StoredToken;
  } catch {
    return null;
  }
}

async function writeStored(t: StoredToken): Promise<void> {
  await ensureDir();
  await fs.writeFile(TOKEN_FILE, JSON.stringify(t, null, 2), "utf-8");
}

export async function clearStored(): Promise<void> {
  try {
    await fs.unlink(TOKEN_FILE);
  } catch {
    /* noop */
  }
}

export async function getStatus(): Promise<{ connected: boolean; email?: string; configured: boolean }> {
  if (!isConfigured()) return { connected: false, configured: false };
  const t = await readStored();
  return { connected: Boolean(t?.refresh_token), email: t?.email, configured: true };
}

export async function exchangeCodeForToken(code: string): Promise<StoredToken> {
  const body = new URLSearchParams({
    code,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uri: REDIRECT_URI,
    grant_type: "authorization_code",
  });
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Token exchange failed (${resp.status}): ${text.slice(0, 300)}`);
  }
  const data = (await resp.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    id_token?: string;
  };
  if (!data.refresh_token) {
    throw new Error("No refresh_token returned. Revoke the app at https://myaccount.google.com/permissions and retry.");
  }
  let email: string | undefined;
  try {
    const ui = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (ui.ok) {
      const u = (await ui.json()) as { email?: string };
      email = u.email;
    }
  } catch {
    /* noop */
  }
  const stored: StoredToken = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expiry: Date.now() + (data.expires_in - 60) * 1000,
    email,
  };
  await writeStored(stored);
  return stored;
}

async function refreshAccessToken(stored: StoredToken): Promise<StoredToken> {
  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token: stored.refresh_token,
    grant_type: "refresh_token",
  });
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Token refresh failed (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = (await resp.json()) as { access_token: string; expires_in: number };
  const next: StoredToken = {
    ...stored,
    access_token: data.access_token,
    expiry: Date.now() + (data.expires_in - 60) * 1000,
  };
  await writeStored(next);
  return next;
}

export async function getValidAccessToken(): Promise<string> {
  if (!isConfigured()) {
    const e = new Error("Google OAuth not configured. Set GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET.");
    (e as Error & { status?: number }).status = 503;
    throw e;
  }
  const stored = await readStored();
  if (!stored) {
    const e = new Error("Gmail not connected. Tap 'Connect Gmail' to sign in.");
    (e as Error & { status?: number }).status = 401;
    throw e;
  }
  if (Date.now() < stored.expiry) return stored.access_token;
  const refreshed = await refreshAccessToken(stored);
  return refreshed.access_token;
}
