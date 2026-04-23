import { logger } from "./logger";

export type UrlVerdict = {
  url: string;
  verdict: "SAFE" | "MALICIOUS" | "UNKNOWN";
  threatType?: string;
};

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>()"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/[^\s<>()"']*)/gi;
const BARE_DOMAIN_RE = /\b((?:[a-z0-9-]+\.)+(?:com|in|net|org|co|io|app|shop|click|top|tk|xyz|info|biz|live|site|online|store|me|pro|link|zip))\b/gi;

export function extractUrls(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(URL_RE)) {
    found.add(normalizeUrl(m[1]));
  }
  for (const m of text.matchAll(BARE_DOMAIN_RE)) {
    found.add(normalizeUrl(m[1]));
  }
  return Array.from(found);
}

function normalizeUrl(raw: string): string {
  let u = raw.trim().replace(/[.,;)>\]'"]+$/, "");
  if (!/^https?:\/\//i.test(u)) {
    u = "http://" + u;
  }
  return u;
}

export async function checkUrls(urls: string[]): Promise<UrlVerdict[]> {
  if (urls.length === 0) return [];
  const apiKey = process.env["GOOGLE_SAFE_BROWSING_API_KEY"];
  if (!apiKey) {
    return urls.map((u) => ({ url: u, verdict: "UNKNOWN" as const }));
  }

  const results = await Promise.all(
    urls.map(async (url): Promise<UrlVerdict> => {
      try {
        const body = {
          client: { clientId: "scamshield", clientVersion: "1.0" },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
          },
        };
        const resp = await fetch(
          `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
        );
        if (!resp.ok) {
          logger.warn({ url, status: resp.status }, "safe browsing non-ok");
          return { url, verdict: "UNKNOWN" };
        }
        const data = (await resp.json()) as { matches?: Array<{ threatType?: string }> };
        if (data.matches && data.matches.length > 0) {
          return {
            url,
            verdict: "MALICIOUS",
            threatType: data.matches[0]?.threatType,
          };
        }
        return { url, verdict: "SAFE" };
      } catch (err) {
        logger.warn({ err, url }, "safe browsing error");
        return { url, verdict: "UNKNOWN" };
      }
    }),
  );

  return results;
}
