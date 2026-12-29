import { useEffect, useMemo, useRef, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Loader2,
  Link as LinkIcon,
  Send,
  Sparkles,
} from "lucide-react";
import { OtpSafetyBanner } from "@/components/OtpSafetyBanner";

const API_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

type Category = "AUTO" | "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER";

type UrlVerdict = {
  url: string;
  verdict: "SAFE" | "MALICIOUS" | "UNKNOWN";
  threatType?: string;
};

type AnalyzeResult = {
  status: "SAFE" | "SUSPICIOUS" | "SCAM";
  confidence: number;
  language: "en" | "hi" | "hinglish";
  category: "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER";
  reasons: string[];
  highlights: string[];
  urls: UrlVerdict[];
};

type Example = {
  id: string;
  label: string;
  category: Exclude<Category, "AUTO">;
  language: "en" | "hi" | "hinglish";
  text: string;
};

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "AUTO", label: "Auto-detect" },
  { value: "UPI", label: "UPI / Payment" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "SMS", label: "SMS" },
  { value: "EMAIL", label: "Email" },
  { value: "LINK", label: "Link / URL" },
  { value: "OTHER", label: "Other" },
];

const STATUS_META: Record<
  AnalyzeResult["status"],
  { label: string; classes: string; Icon: typeof ShieldCheck }
> = {
  SAFE: {
    label: "Safe",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: ShieldCheck,
  },
  SUSPICIOUS: {
    label: "Suspicious",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: ShieldAlert,
  },
  SCAM: {
    label: "Scam",
    classes: "bg-red-50 text-red-700 border-red-200",
    Icon: ShieldX,
  },
};

const URL_VERDICT_META: Record<
  UrlVerdict["verdict"],
  { label: string; classes: string }
> = {
  SAFE: {
    label: "Safe",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  MALICIOUS: {
    label: "Malicious",
    classes: "bg-red-50 text-red-700 border-red-200",
  },
  UNKNOWN: {
    label: "Unknown",
    classes: "bg-slate-50 text-slate-600 border-slate-200",
  },
};

const LANGUAGE_LABEL: Record<AnalyzeResult["language"], string> = {
  en: "English",
  hi: "हिन्दी",
  hinglish: "Hinglish",
};

function HighlightedText({
  text,
  highlights,
  reasons,
}: {
  text: string;
  highlights: string[];
  reasons: string[];
}) {
  const segments = useMemo(() => {
    if (!highlights.length) return [{ text, hi: -1 as number }];
    const ranges: { start: number; end: number; idx: number }[] = [];
    highlights.forEach((h, idx) => {
      if (!h) return;
      const start = text.indexOf(h);
      if (start >= 0) ranges.push({ start, end: start + h.length, idx });
    });
    ranges.sort((a, b) => a.start - b.start);
    const merged: typeof ranges = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r.start < last.end) continue;
      merged.push(r);
    }
    const out: { text: string; hi: number }[] = [];
    let cursor = 0;
    for (const r of merged) {
      if (r.start > cursor) out.push({ text: text.slice(cursor, r.start), hi: -1 });
      out.push({ text: text.slice(r.start, r.end), hi: r.idx });
      cursor = r.end;
    }
    if (cursor < text.length) out.push({ text: text.slice(cursor), hi: -1 });
    return out;
  }, [text, highlights]);

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
      {segments.map((s, i) =>
        s.hi >= 0 ? (
          <Tooltip key={i}>
            <TooltipTrigger asChild>
              <mark
                data-testid={`highlight-${s.hi}`}
                className="bg-red-100 text-red-900 underline decoration-red-500 decoration-wavy underline-offset-2 rounded px-0.5 cursor-help"
              >
                {s.text}
              </mark>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {reasons[s.hi] ?? "Red flag"}
            </TooltipContent>
          </Tooltip>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}

export default function Home() {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("AUTO");
  const [examples, setExamples] = useState<Example[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [analyzedText, setAnalyzedText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/examples`)
      .then((r) => r.json())
      .then((d: { examples: Example[] }) => setExamples(d.examples ?? []))
      .catch(() => setExamples([]));
  }, []);

  async function runAnalyze(inputText: string, cat: Category) {
    if (!inputText.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setAnalyzedText(inputText);
    try {
      const resp = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText, category: cat }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error ?? "Analyze failed");
      }
      setResult(data as AnalyzeResult);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleExampleClick(ex: Example) {
    setText(ex.text);
    setCategory("AUTO");
    runAnalyze(ex.text, "AUTO");
  }

  const meta = result ? STATUS_META[result.status] : null;
  const StatusIcon = meta?.Icon;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <header className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            Powered by Gemini · Hindi · English · Hinglish
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Satark AI
          </h1>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">
            Paste any suspicious message, link, UPI ID or email. Get an instant verdict
            with plain-English red flags.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">
            🇮🇳 Indians lost ₹11,333 crore to cyber fraud in 2024
          </div>
        </header>

        <OtpSafetyBanner />

        <Card className="shadow-sm" data-testid="card-paste">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label htmlFor="message-input" className="text-sm font-medium text-slate-700">
                Paste a message, link, UPI ID, or email
              </label>
              <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                <SelectTrigger aria-label="Message category" className="w-full sm:w-48" data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              id="message-input"
              aria-describedby="message-char-count"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 5000))}
              placeholder="Hi, I sent you ₹5,000 by mistake on PhonePe. Please approve this collect request and enter your UPI PIN to receive the refund…"
              className="mt-3 min-h-[140px] resize-y text-sm"
              maxLength={5000}
              data-testid="textarea-input"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span id="message-char-count" className="text-xs text-slate-500">
                {text.length}/5000 characters
              </span>
              <Button
                onClick={() => runAnalyze(text, category)}
                disabled={loading || !text.trim()}
                aria-busy={loading}
                size="lg"
                className="min-w-[160px]"
                data-testid="button-analyze"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>Analyze</>
                )}
              </Button>
            </div>

            {examples.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Try a real scam — one click
                </div>
                <div className="flex flex-wrap gap-2">
                  {examples.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => handleExampleClick(ex)}
                      disabled={loading}
                      data-testid={`chip-${ex.id}`}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2 disabled:opacity-50"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" data-testid="error-message">
            {error}
          </div>
        )}

        {result && meta && StatusIcon && (
          <div ref={resultRef} className="mt-6 space-y-4" data-testid="result-card">
            <p role="status" className="sr-only">
              Result: {meta.label}. Confidence {result.confidence}.
            </p>
            <Card className={`border-2 ${meta.classes}`}>
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-full ${meta.classes} border`}>
                      <StatusIcon className="h-7 w-7" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold leading-tight" data-testid="text-status">
                        {meta.label}
                      </div>
                      <div className="text-sm opacity-80">
                        {result.category} · {LANGUAGE_LABEL[result.language]}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wide opacity-70">Confidence</div>
                    <div className="text-3xl font-bold" data-testid="text-confidence">{result.confidence}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">
                  Original message
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="rounded-md bg-slate-50 p-3">
                  <HighlightedText
                    text={analyzedText}
                    highlights={result.highlights}
                    reasons={result.reasons}
                  />
                </div>
              </CardContent>
            </Card>

            {result.reasons.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-slate-700">
                    Red flags
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <ul className="space-y-2" data-testid="list-reasons">
                    {result.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-800">
                        <span className="mt-1 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-500" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {result.urls.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <LinkIcon className="h-4 w-4" />
                    Link safety check
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <ul className="divide-y divide-slate-100" data-testid="list-urls">
                    {result.urls.map((u, i) => {
                      const um = URL_VERDICT_META[u.verdict];
                      return (
                        <li key={i} className="flex items-center justify-between gap-3 py-2">
                          <span className="truncate text-xs text-slate-700" title={u.url}>
                            {u.url}
                          </span>
                          <Badge
                            variant="outline"
                            className={`shrink-0 ${um.classes}`}
                          >
                            {um.label}
                            {u.threatType ? ` · ${u.threatType}` : ""}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Coming soon: forward suspicious messages to us
              </div>
              <div className="text-sm text-slate-600">
                Forward any suspicious SMS or WhatsApp to{" "}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                  scamshield@demo
                </span>{" "}
                and get a verdict back instantly — no app install needed.
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Built for India · Satark AI · Detection by Gemini, links checked by Google Safe Browsing
        </footer>
      </div>
    </div>
  );
}
