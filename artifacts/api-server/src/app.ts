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

const SYSTEM_PROMPT = `You are ScamShield AI, an expert scam detector.
For any input (message, link, email), reply with strict JSON:
{ "status": "SAFE" | "SUSPICIOUS" | "SCAM",
  "confidence": <integer 0-100>,
  "reasons": [<2-4 short bullet strings>] }
Keep reasons short and clear. Flag urgency, suspicious links, OTP/credential requests, and financial threats.`;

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
        { role: "system", content: SYSTEM_PROMPT },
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
