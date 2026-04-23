import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pinoHttp from "pino-http";
import OpenAI from "openai";
import router from "./routes";
import { logger } from "./lib/logger";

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
app.use(express.json({ limit: "1mb" }));

app.use("/api", router);

const openai = new OpenAI({
  apiKey:
    process.env["OPENAI_API_KEY"] ??
    process.env["AI_INTEGRATIONS_OPENAI_API_KEY"],
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
});

const BASE_PROMPT = `You are ScamShield AI, an expert scam detector.
Reply with strict JSON only:
{ "status": "SAFE" | "SUSPICIOUS" | "SCAM",
  "confidence": <integer 0-100>,
  "reasons": [<2-4 short bullet strings>] }
Keep reasons short and clear.`;

const CATEGORY_PROMPTS: Record<string, string> = {
  UPI: `Analyze the input as a UPI payment request (India). Red flags: unknown VPAs/UPI IDs, "collect request" or "request money" disguised as receiving, requests to scan a QR or enter UPI PIN to "receive" money (PIN is only for paying), urgency, refund/cashback bait, fake customer-care numbers, lookalike merchant names, and amount mismatches.`,
  WHATSAPP: `Analyze the input as a WhatsApp message. Red flags: impersonation of family/boss ("new number, it's me…"), unknown international numbers (+44, +1, +234, etc.), job/task offers paying per click, investment/crypto tips, OTP forwarding requests, suspicious links, group adds with prize claims.`,
  SMS: `Analyze the input as an SMS/text message. Red flags: smishing links, fake bank/courier/KYC alerts, OTP requests, shortened URLs, sender IDs that don't match the claimed brand, urgency and account-suspension threats.`,
  EMAIL: `Analyze the input as an email. Red flags: spoofed sender domains, lookalike URLs, attachments urging action, urgent password/security alerts, requests for credentials or wire transfers, business email compromise (BEC) patterns, mismatched reply-to.`,
  LINK: `Analyze the input as a URL. Red flags: punycode/lookalike domains, recently registered domains, URL shorteners, suspicious TLDs (.tk, .top, .zip), credential-harvesting paths, IP-address URLs, mismatched brand and domain, and known phishing patterns.`,
  OTHER: `Analyze the input for general scam signals. Red flags: urgency, suspicious links, OTP/credential requests, and financial threats.`,
};

function buildPrompt(category: string): string {
  const cat = (category || "OTHER").toUpperCase();
  const tail = CATEGORY_PROMPTS[cat] ?? CATEGORY_PROMPTS["OTHER"];
  return `${BASE_PROMPT}\n\n${tail}`;
}

type AnalyzeResult = {
  status: "SAFE" | "SUSPICIOUS" | "SCAM";
  confidence: number;
  reasons: string[];
};

function normalize(raw: string): AnalyzeResult {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    /* fall through */
  }

  const allowed = ["SAFE", "SUSPICIOUS", "SCAM"] as const;
  const upper = String(parsed["status"] ?? "").toUpperCase();
  const status = (allowed as readonly string[]).includes(upper)
    ? (upper as AnalyzeResult["status"])
    : "SUSPICIOUS";

  const rawConf = parsed["confidence"];
  let confidence = typeof rawConf === "number" ? Math.round(rawConf) : 0;
  if (confidence < 0) confidence = 0;
  if (confidence > 100) confidence = 100;

  const rawReasons = parsed["reasons"];
  const reasons = Array.isArray(rawReasons)
    ? rawReasons
        .map((r) => (typeof r === "string" ? r.trim() : ""))
        .filter((r) => r.length > 0)
        .slice(0, 4)
    : [];

  return { status, confidence, reasons };
}

app.post("/analyze", async (req: Request, res: Response) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const category =
    typeof req.body?.category === "string" ? req.body.category : "OTHER";
  if (!text) {
    return res.status(400).json({ error: "Field 'text' is required." });
  }
  if (text.length > 5000) {
    return res
      .status(400)
      .json({ error: "Input too long (max 5000 characters)." });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: buildPrompt(category) },
        { role: "user", content: text },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    return res.json(normalize(raw));
  } catch (err) {
    req.log.error({ err }, "analyze failed");
    return res
      .status(500)
      .json({ error: "Failed to analyze input. Please try again." });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
app.use(express.static(publicDir));
app.get("/", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

export default app;
