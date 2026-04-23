import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { GoogleGenAI } from "@google/genai";
import router from "./routes";
import { logger } from "./lib/logger";
import { extractUrls, checkUrls, type UrlVerdict } from "./lib/safeBrowsing";
import { listRecentGmail } from "./lib/gmail";
import {
  buildAuthUrl,
  clearStored,
  exchangeCodeForToken,
  getRedirectUri,
  getStatus,
  isConfigured,
} from "./lib/googleOauth";
import {
  checkVerification,
  isTwilioConfigured,
  startVerification,
} from "./lib/twilioVerify";
import {
  createSession,
  deleteSession,
  findUserByToken,
  setUserEmail,
  upsertUserByPhone,
} from "./lib/users";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

app.use("/api", router);

const geminiBaseUrl = process.env["AI_INTEGRATIONS_GEMINI_BASE_URL"];
const geminiApiKey = process.env["AI_INTEGRATIONS_GEMINI_API_KEY"];

if (!geminiBaseUrl || !geminiApiKey) {
  logger.warn("Gemini AI integration env vars are missing; /api/analyze will fail.");
}

const ai = new GoogleGenAI({
  apiKey: geminiApiKey ?? "missing",
  httpOptions: {
    apiVersion: "",
    baseUrl: geminiBaseUrl,
  },
});

const CATEGORY_GUIDANCE: Record<string, string> = {
  UPI: `UPI payments (India). Red flags: unknown VPAs, "collect request" / "request money" disguised as receiving, asking the user to enter UPI PIN to RECEIVE money (PIN is only for paying), urgency, refund/cashback bait, fake customer-care numbers, lookalike merchant names, amount mismatches.`,
  WHATSAPP: `WhatsApp messages. Red flags: family/boss impersonation ("new number, it's me"), unknown international numbers (+44, +1, +234, +92...), part-time job / task / like-and-earn offers, investment/crypto tips with guaranteed returns, OTP forwarding requests, suspicious links, prize/lottery/KBC wins, group adds with claims.`,
  SMS: `SMS / text messages. Red flags: smishing links, fake bank / courier / KYC / parcel-held alerts, OTP requests, shortened or lookalike URLs, sender IDs that don't match the claimed brand, urgency and account-suspension threats, PAN/Aadhaar update threats.`,
  EMAIL: `Email. Red flags: spoofed sender domains, lookalike URLs, attachments urging action, urgent password / security alerts, requests for credentials or wire transfers, business email compromise (BEC), mismatched reply-to, refund/cashback bait.`,
  LINK: `URL safety. Red flags: punycode/lookalike domains, recently registered domains, URL shorteners (bit.ly, t.me, tinyurl), suspicious TLDs (.tk, .top, .zip, .click, .shop), credential-harvesting paths, IP-address URLs, mismatched brand and domain.`,
  OTHER: `General scam signals: urgency, suspicious links, OTP/credential requests, financial threats, fake job offers, lottery wins, fake delivery / KYC, investment fraud, impersonation.`,
  AUTO: `Auto-detect the category from the input. Common Indian scam categories: UPI, WHATSAPP, SMS, EMAIL, LINK. Apply the relevant red flags.`,
};

function buildSystemPrompt(category: string): string {
  const cat = (category || "AUTO").toUpperCase();
  const tail = CATEGORY_GUIDANCE[cat] ?? CATEGORY_GUIDANCE["OTHER"];
  return `You are Satark AI, an expert detector of Indian online scams (UPI fraud, fake jobs, OTP theft, fake KYC/courier, lottery, investment fraud, WhatsApp impersonation, phishing).

The user will paste a message, link, UPI ID, or email. Analyze it and reply with STRICT JSON ONLY (no markdown, no commentary), matching this shape exactly:

{
  "status": "SAFE" | "SUSPICIOUS" | "SCAM",
  "confidence": <integer 0-100>,
  "language": "en" | "hi" | "hinglish",
  "category": "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER",
  "reasons": [<2-4 short bullet strings>],
  "highlights": [<exact substrings copied verbatim from the user input that triggered each reason>]
}

Rules:
- Detect the language of the input. If the input is in Hindi (Devanagari) reply with reasons in Hindi. If it is Hinglish (Hindi written in Latin letters) reply in Hinglish. Otherwise reply in English. Match the user's language exactly.
- "highlights" MUST be substrings copied character-for-character from the user input. Do not paraphrase, do not translate, do not add quotes. Each highlight should be 2-12 words. Aim for one highlight per reason, in the same order.
- "confidence" is your overall certainty that the verdict is correct, 0-100.
- SAFE = clearly legitimate or neutral. SUSPICIOUS = some red flags but ambiguous. SCAM = clearly a scam.
- Genuine bank/OTP messages that explicitly say "do not share OTP" are SAFE.
- If the caller passed a specific category, prioritize that category's red flags but still auto-correct "category" in the output if it's clearly something else.

Category focus:
${tail}`;
}

type AnalyzeResult = {
  status: "SAFE" | "SUSPICIOUS" | "SCAM";
  confidence: number;
  language: "en" | "hi" | "hinglish";
  category: "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER";
  reasons: string[];
  highlights: string[];
  urls: UrlVerdict[];
};

function normalize(raw: string, input: string): Omit<AnalyzeResult, "urls"> {
  let parsed: Record<string, unknown> = {};
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    /* fall through */
  }

  const allowedStatus = ["SAFE", "SUSPICIOUS", "SCAM"] as const;
  const upperStatus = String(parsed["status"] ?? "").toUpperCase();
  const status = (allowedStatus as readonly string[]).includes(upperStatus)
    ? (upperStatus as AnalyzeResult["status"])
    : "SUSPICIOUS";

  const rawConf = parsed["confidence"];
  let confidence = typeof rawConf === "number" ? Math.round(rawConf) : 0;
  if (confidence < 0) confidence = 0;
  if (confidence > 100) confidence = 100;

  const allowedLang = ["en", "hi", "hinglish"] as const;
  const lowerLang = String(parsed["language"] ?? "").toLowerCase();
  const language = (allowedLang as readonly string[]).includes(lowerLang)
    ? (lowerLang as AnalyzeResult["language"])
    : "en";

  const allowedCat = ["UPI", "WHATSAPP", "SMS", "EMAIL", "LINK", "OTHER"] as const;
  const upperCat = String(parsed["category"] ?? "").toUpperCase();
  const category = (allowedCat as readonly string[]).includes(upperCat)
    ? (upperCat as AnalyzeResult["category"])
    : "OTHER";

  const rawReasons = parsed["reasons"];
  const reasons = Array.isArray(rawReasons)
    ? rawReasons
        .map((r) => (typeof r === "string" ? r.trim() : ""))
        .filter((r) => r.length > 0)
        .slice(0, 4)
    : [];

  const rawHighlights = parsed["highlights"];
  const highlights = Array.isArray(rawHighlights)
    ? rawHighlights
        .map((h) => (typeof h === "string" ? h.trim() : ""))
        .filter((h) => h.length > 0 && input.includes(h))
        .slice(0, 6)
    : [];

  return { status, confidence, language, category, reasons, highlights };
}

app.post("/api/analyze", async (req: Request, res: Response) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const category =
    typeof req.body?.category === "string" ? req.body.category : "AUTO";
  if (!text) {
    return res.status(400).json({ error: "Field 'text' is required." });
  }
  if (text.length > 5000) {
    return res
      .status(400)
      .json({ error: "Input too long (max 5000 characters)." });
  }

  try {
    const urls = extractUrls(text);
    const [completion, urlVerdicts] = await Promise.all([
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [{ text: `Analyze this input:\n\n${text}` }],
          },
        ],
        config: {
          systemInstruction: buildSystemPrompt(category),
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
        },
      }),
      checkUrls(urls),
    ]);

    const raw = completion.text ?? "{}";
    const result = normalize(raw, text);
    return res.json({ ...result, urls: urlVerdicts });
  } catch (err) {
    req.log.error({ err }, "analyze failed");
    return res
      .status(500)
      .json({ error: "Failed to analyze input. Please try again." });
  }
});

async function analyzeText(text: string, category: string) {
  const urls = extractUrls(text);
  const [completion, urlVerdicts] = await Promise.all([
    ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: `Analyze this input:\n\n${text}` }] }],
      config: {
        systemInstruction: buildSystemPrompt(category),
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
      },
    }),
    checkUrls(urls),
  ]);
  const raw = completion.text ?? "{}";
  return { ...normalize(raw, text), urls: urlVerdicts };
}

app.get("/api/google/status", async (_req: Request, res: Response) => {
  const status = await getStatus();
  return res.json({ ...status, redirectUri: getRedirectUri() });
});

app.get("/api/google/auth", (_req: Request, res: Response) => {
  if (!isConfigured()) {
    return res
      .status(503)
      .send("Google OAuth not configured. Set GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET.");
  }
  const state = Math.random().toString(36).slice(2, 12);
  return res.redirect(buildAuthUrl(state));
});

app.get("/api/google/callback", async (req: Request, res: Response) => {
  const code = typeof req.query["code"] === "string" ? req.query["code"] : "";
  const errParam = typeof req.query["error"] === "string" ? req.query["error"] : "";
  if (errParam) {
    return res.status(400).send(`<html><body style="font-family:sans-serif;padding:32px"><h2>Sign-in cancelled</h2><p>${errParam}</p><p>Close this tab and try again.</p></body></html>`);
  }
  if (!code) return res.status(400).send("Missing code");
  try {
    const stored = await exchangeCodeForToken(code);
    return res.send(`<html><body style="font-family:sans-serif;padding:32px;text-align:center">
      <h2>Gmail connected ✓</h2>
      <p>Signed in as <b>${stored.email ?? "your account"}</b>.</p>
      <p>You can close this tab and return to the Satark AI app.</p>
      <script>setTimeout(()=>{try{window.close()}catch(e){}}, 1500)</script>
    </body></html>`);
  } catch (err) {
    req.log.error({ err }, "OAuth callback failed");
    const message = err instanceof Error ? err.message : "OAuth failed";
    return res.status(500).send(`<html><body style="font-family:sans-serif;padding:32px"><h2>Sign-in failed</h2><pre style="white-space:pre-wrap">${message}</pre></body></html>`);
  }
});

app.post("/api/google/disconnect", async (_req: Request, res: Response) => {
  await clearStored();
  return res.json({ ok: true });
});

app.get("/api/email/sync", async (req: Request, res: Response) => {
  try {
    const messages = await listRecentGmail({ max: 12 });
    if (messages.length === 0) {
      return res.json({ messages: [], note: "No new emails in your inbox in the last 24h." });
    }
    const results = await Promise.all(
      messages.map(async (m) => {
        const composed = `From: ${m.from}\nSubject: ${m.subject}\n\n${m.body || m.snippet}`.trim();
        try {
          const analysis = await analyzeText(composed.slice(0, 5000), "EMAIL");
          return {
            id: m.id,
            from: m.from,
            subject: m.subject,
            snippet: m.snippet,
            date: m.date,
            ...analysis,
          };
        } catch (err) {
          req.log.warn({ err, id: m.id }, "email scan failed");
          return null;
        }
      }),
    );
    return res.json({ messages: results.filter(Boolean) });
  } catch (err) {
    req.log.error({ err }, "gmail sync failed");
    const message = err instanceof Error ? err.message : "Gmail sync failed";
    const status = (err as { status?: number } | null)?.status;
    const httpStatus = status === 401 || status === 403 ? status : 502;
    return res.status(httpStatus).json({ error: message });
  }
});

const INBOUND_SECRET = process.env["INBOUND_WEBHOOK_SECRET"] ?? "";

function checkWebhookAuth(req: Request): boolean {
  if (!INBOUND_SECRET) return false;
  const header = req.header("x-satark-secret") ?? "";
  const query = typeof req.query.secret === "string" ? req.query.secret : "";
  return header === INBOUND_SECRET || query === INBOUND_SECRET;
}

type ForwardedItem = {
  id: string;
  from: string;
  subject: string;
  receivedAt: number;
  status: "SAFE" | "SUSPICIOUS" | "SCAM";
  confidence: number;
  reasons: string[];
  highlights: string[];
  urls: UrlVerdict[];
  preview: string;
};

const forwardedInbox: ForwardedItem[] = [];
const FORWARDED_MAX = 100;

app.post("/api/email/inbound", async (req: Request, res: Response) => {
  if (!checkWebhookAuth(req)) {
    return res.status(401).json({ error: "Unauthorized. Configure INBOUND_WEBHOOK_SECRET and pass it via x-satark-secret header or ?secret= query." });
  }
  try {
    const body = req.body ?? {};
    const from = String(body.sender ?? body.from ?? body.From ?? "unknown@unknown");
    const subject = String(body.subject ?? body.Subject ?? "(no subject)");
    const textBody = String(
      body["body-plain"] ?? body.text ?? body.body ?? body.bodyPlain ?? body["stripped-text"] ?? "",
    );
    const composed = `From: ${from}\nSubject: ${subject}\n\n${textBody}`.slice(0, 5000).trim();
    if (composed.length < 12) {
      return res.status(400).json({ error: "Empty email payload." });
    }
    const analysis = await analyzeText(composed, "EMAIL");
    const item: ForwardedItem = {
      id: `fwd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      from,
      subject,
      receivedAt: Date.now(),
      status: analysis.status,
      confidence: analysis.confidence,
      reasons: analysis.reasons,
      highlights: analysis.highlights,
      urls: analysis.urls,
      preview: textBody.slice(0, 240),
    };
    forwardedInbox.unshift(item);
    if (forwardedInbox.length > FORWARDED_MAX) forwardedInbox.length = FORWARDED_MAX;
    return res.json({ ok: true, status: item.status });
  } catch (err) {
    req.log.error({ err }, "email inbound failed");
    return res.status(500).json({ error: "Failed to process inbound email." });
  }
});

app.get("/api/email/forwarded", (req: Request, res: Response) => {
  if (!checkWebhookAuth(req)) {
    return res.status(401).json({ error: "Unauthorized. Pass x-satark-secret header or ?secret= query." });
  }
  return res.json({ messages: forwardedInbox });
});

// Simple in-memory rate limiter per phone for OTP endpoints
type RateBucket = { count: number; resetAt: number };
const otpStartBuckets = new Map<string, RateBucket>();
const otpVerifyBuckets = new Map<string, RateBucket>();

function rateLimit(map: Map<string, RateBucket>, key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = map.get(key);
  if (!b || b.resetAt < now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!cleaned) return null;
  if (cleaned.startsWith("+")) {
    return /^\+\d{8,15}$/.test(cleaned) ? cleaned : null;
  }
  // Default to India country code if 10 digits provided
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^\d{11,15}$/.test(cleaned)) return `+${cleaned}`;
  return null;
}

app.get("/api/auth/status", (_req: Request, res: Response) => {
  return res.json({ twilioConfigured: isTwilioConfigured() });
});

app.post("/api/auth/otp/start", async (req: Request, res: Response) => {
  const rawPhone = typeof req.body?.phone === "string" ? req.body.phone : "";
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    return res.status(400).json({ error: "Enter a valid phone number." });
  }
  if (!isTwilioConfigured()) {
    return res.status(503).json({ error: "SMS provider not configured. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID." });
  }
  if (!rateLimit(otpStartBuckets, phone, 5, 60 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many OTP requests. Try again later." });
  }
  try {
    const r = await startVerification(phone);
    return res.json({ ok: true, phone, status: r.status });
  } catch (err) {
    req.log.error({ err, phone }, "twilio verification start failed");
    const message = err instanceof Error ? err.message : "Failed to send OTP";
    return res.status(502).json({ error: message });
  }
});

app.post("/api/auth/otp/verify", async (req: Request, res: Response) => {
  const rawPhone = typeof req.body?.phone === "string" ? req.body.phone : "";
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  const phone = normalizePhone(rawPhone);
  if (!phone || !/^\d{4,8}$/.test(code)) {
    return res.status(400).json({ error: "Phone and 6-digit code are required." });
  }
  if (!isTwilioConfigured()) {
    return res.status(503).json({ error: "SMS provider not configured." });
  }
  if (!rateLimit(otpVerifyBuckets, phone, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many verification attempts. Try again later." });
  }
  try {
    const result = await checkVerification(phone, code);
    if (!result.approved) {
      return res.status(401).json({ error: "Incorrect or expired code." });
    }
    const user = await upsertUserByPhone(phone);
    const session = await createSession(user.id);
    return res.json({ token: session.token, user: { id: user.id, phone: user.phone, email: user.email ?? null } });
  } catch (err) {
    req.log.error({ err, phone }, "twilio verification check failed");
    const message = err instanceof Error ? err.message : "Verification failed";
    return res.status(502).json({ error: message });
  }
});

function getBearer(req: Request): string {
  const h = req.header("authorization") ?? "";
  return h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : "";
}

app.get("/api/auth/me", async (req: Request, res: Response) => {
  const token = getBearer(req);
  const user = await findUserByToken(token);
  if (!user) return res.status(401).json({ error: "Not authenticated" });
  return res.json({ user: { id: user.id, phone: user.phone, email: user.email ?? null } });
});

app.post("/api/auth/logout", async (req: Request, res: Response) => {
  const token = getBearer(req);
  if (token) await deleteSession(token);
  return res.json({ ok: true });
});

app.post("/api/auth/email", async (req: Request, res: Response) => {
  const token = getBearer(req);
  const user = await findUserByToken(token);
  if (!user) return res.status(401).json({ error: "Not authenticated" });
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email." });
  }
  const updated = await setUserEmail(user.id, email || null);
  if (!updated) return res.status(500).json({ error: "Failed to update email" });
  return res.json({ user: { id: updated.id, phone: updated.phone, email: updated.email ?? null } });
});

export default app;
