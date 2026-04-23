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
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

const openai = new OpenAI({
  apiKey:
    process.env["OPENAI_API_KEY"] ??
    process.env["AI_INTEGRATIONS_OPENAI_API_KEY"],
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
});

const SYSTEM_PROMPT =
  "You are a scam detection AI. Classify the input as SAFE, SUSPICIOUS, or SCAM. Provide a confidence percentage (0-100) and 2-4 short bullet-point reasons. Keep reasons short and clear. Highlight red flags like urgency, suspicious links, OTP requests, or financial threats.";

app.post("/analyze", async (req: Request, res: Response) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res
        .status(400)
        .json({ error: "Field 'text' is required." });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Analyze the following input and reply ONLY with strict JSON of the shape {"status":"SAFE|SUSPICIOUS|SCAM","confidence":<0-100 integer>,"reasons":["short reason 1","short reason 2","short reason 3"]}. Input:\n\n${text}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: {
      status?: string;
      confidence?: number;
      reasons?: unknown;
    } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }

    const allowed = ["SAFE", "SUSPICIOUS", "SCAM"];
    const upperStatus = (parsed.status ?? "").toString().toUpperCase();
    const status = allowed.includes(upperStatus) ? upperStatus : "SUSPICIOUS";

    let confidence =
      typeof parsed.confidence === "number"
        ? Math.round(parsed.confidence)
        : 0;
    if (confidence < 0) confidence = 0;
    if (confidence > 100) confidence = 100;

    const reasons = Array.isArray(parsed.reasons)
      ? parsed.reasons
          .map((r) => (typeof r === "string" ? r.trim() : ""))
          .filter((r) => r.length > 0)
      : [];

    return res.json({ status, confidence, reasons });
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
