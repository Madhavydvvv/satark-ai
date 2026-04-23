import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { GoogleGenAI } from "@google/genai";
import router from "./routes";
import { logger } from "./lib/logger";
import { extractUrls, checkUrls, type UrlVerdict } from "./lib/safeBrowsing";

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

app.post("/api/voice-analyze", async (req: Request, res: Response) => {
  const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
  const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "audio/m4a";
  if (!audioBase64) {
    return res.status(400).json({ error: "Field 'audioBase64' is required." });
  }
  if (audioBase64.length > 8_000_000) {
    return res.status(400).json({ error: "Audio too large (max ~6MB)." });
  }

  try {
    const completion = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: audioBase64, mimeType } },
            {
              text:
                "First transcribe this Indian phone call audio (preserve Hindi/Hinglish/English). Then evaluate it for scam indicators (fake police, fake bank/RBI, fake KYC, OTP request, parcel/courier scam, lottery/KBC, investment, digital arrest, fraud impersonation). Reply with STRICT JSON ONLY:\n\n{\n  \"transcript\": \"<full transcript>\",\n  \"status\": \"SAFE\" | \"SUSPICIOUS\" | \"SCAM\",\n  \"confidence\": <0-100>,\n  \"language\": \"en\" | \"hi\" | \"hinglish\",\n  \"category\": \"OTHER\",\n  \"reasons\": [<2-4 short bullets>],\n  \"highlights\": [<exact transcript substrings, 2-12 words>]\n}",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
      },
    });

    const raw = completion.text ?? "{}";
    let parsed: Record<string, unknown> = {};
    try {
      const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      /* fall through */
    }

    const transcript = typeof parsed["transcript"] === "string" ? parsed["transcript"] : "";
    const result = normalize(raw, transcript);
    return res.json({ ...result, transcript, urls: [] });
  } catch (err) {
    req.log.error({ err }, "voice-analyze failed");
    return res.status(500).json({ error: "Failed to analyze audio. Please try again." });
  }
});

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

export default app;
