import { getValidAccessToken } from "./googleOauth";

export type GmailMessage = {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  body: string;
  date: number;
};

function decodeBase64Url(input: string): string {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    return Buffer.from(normalized, "base64").toString("utf-8");
  } catch {
    return "";
  }
}

type GmailHeader = { name: string; value: string };
type GmailPart = { mimeType?: string; body?: { data?: string; size?: number }; parts?: GmailPart[] };
type GmailFullMessage = {
  id: string;
  threadId: string;
  snippet?: string;
  internalDate?: string;
  payload?: { headers?: GmailHeader[]; mimeType?: string; body?: { data?: string }; parts?: GmailPart[] };
};

function extractBody(payload: GmailFullMessage["payload"]): string {
  if (!payload) return "";
  const walk = (part: GmailPart): string => {
    if (part.mimeType === "text/plain" && part.body?.data) return decodeBase64Url(part.body.data);
    if (part.parts) {
      for (const p of part.parts) {
        const r = walk(p);
        if (r) return r;
      }
    }
    if (part.mimeType === "text/html" && part.body?.data) {
      return decodeBase64Url(part.body.data).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }
    return "";
  };
  if (payload.body?.data) {
    const top = decodeBase64Url(payload.body.data);
    if (top) return top;
  }
  if (payload.parts) {
    for (const p of payload.parts) {
      const r = walk(p);
      if (r) return r;
    }
  }
  return "";
}

function findHeader(headers: GmailHeader[] | undefined, name: string): string {
  if (!headers) return "";
  const h = headers.find((x) => x.name.toLowerCase() === name.toLowerCase());
  return h?.value ?? "";
}

async function gmailFetch(url: string, token: string): Promise<Response> {
  return fetch(url, { headers: { Authorization: `Bearer ${token}` } });
}

export async function listRecentGmail(opts: { sinceMs?: number; max?: number } = {}): Promise<GmailMessage[]> {
  const max = opts.max ?? 15;
  const sinceMs = opts.sinceMs ?? Date.now() - 24 * 60 * 60 * 1000;
  const after = Math.floor(sinceMs / 1000);
  const q = encodeURIComponent(`in:inbox after:${after}`);

  const token = await getValidAccessToken();
  const listResp = await gmailFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${max}&q=${q}`,
    token,
  );
  if (!listResp.ok) {
    const text = await listResp.text();
    const err = new Error(`Gmail list failed (${listResp.status}): ${text.slice(0, 200)}`);
    (err as Error & { status?: number }).status = listResp.status;
    throw err;
  }
  const list = (await listResp.json()) as { messages?: { id: string }[] };
  const ids = (list.messages ?? []).map((m) => m.id).slice(0, max);
  if (ids.length === 0) return [];

  const messages: GmailMessage[] = [];
  for (const id of ids) {
    try {
      const resp = await gmailFetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=full`,
        token,
      );
      if (!resp.ok) continue;
      const m = (await resp.json()) as GmailFullMessage;
      const headers = m.payload?.headers;
      messages.push({
        id: m.id,
        threadId: m.threadId,
        from: findHeader(headers, "From"),
        subject: findHeader(headers, "Subject"),
        snippet: m.snippet ?? "",
        body: extractBody(m.payload).slice(0, 4000),
        date: Number(m.internalDate ?? Date.now()),
      });
    } catch {
      /* skip individual */
    }
  }
  return messages;
}
