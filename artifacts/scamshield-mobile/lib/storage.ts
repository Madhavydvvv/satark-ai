import AsyncStorage from "@react-native-async-storage/async-storage";

const K_HISTORY = "satark.history.v1";
const K_BLOCKED = "satark.blockedSenders.v1";
const K_SEEN_SMS = "satark.seenSms.v1";
const K_BG_ENABLED = "satark.bgEnabled.v1";

export type HistoryEntry = {
  id: string;
  source: "SMS" | "CALL" | "UPI" | "EMAIL";
  sender: string;
  status: "SAFE" | "SUSPICIOUS" | "SCAM";
  category: string;
  amount?: number;
  scannedAt: number;
};

export async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(K_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendHistory(entry: HistoryEntry): Promise<HistoryEntry[]> {
  const list = await loadHistory();
  const next = [entry, ...list.filter((e) => e.id !== entry.id)].slice(0, 500);
  await AsyncStorage.setItem(K_HISTORY, JSON.stringify(next));
  return next;
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(K_HISTORY);
}

const K_DEMO_SEED = "satark.demoSeed.v1";

const DEMO_TEMPLATES: Omit<HistoryEntry, "id" | "scannedAt">[] = [
  { source: "SMS", sender: "VK-KOTAKB", status: "SCAM", category: "Bank phishing", amount: 24999 },
  { source: "SMS", sender: "AX-SBIINB", status: "SCAM", category: "Bank phishing", amount: 9800 },
  { source: "SMS", sender: "VM-PAYTMB", status: "SUSPICIOUS", category: "UPI request", amount: 1500 },
  { source: "SMS", sender: "VD-IRCTCM", status: "SAFE", category: "Booking" },
  { source: "CALL", sender: "+91 98201 33344", status: "SCAM", category: "KYC fraud", amount: 50000 },
  { source: "CALL", sender: "+91 78900 12233", status: "SUSPICIOUS", category: "Loan offer" },
  { source: "CALL", sender: "+91 99888 77665", status: "SCAM", category: "Customs scam", amount: 32000 },
  { source: "UPI", sender: "support@oksbi", status: "SCAM", category: "Fake refund", amount: 4999 },
  { source: "UPI", sender: "rewards@okhdfc", status: "SUSPICIOUS", category: "Cashback bait", amount: 199 },
  { source: "EMAIL", sender: "alerts@hdfc-secure.in", status: "SCAM", category: "Phishing", amount: 18500 },
  { source: "EMAIL", sender: "noreply@amaz0n-orders.com", status: "SCAM", category: "Order phishing", amount: 7499 },
  { source: "EMAIL", sender: "billing@netflx-india.com", status: "SUSPICIOUS", category: "Billing scam", amount: 649 },
  { source: "EMAIL", sender: "team@flipkart.com", status: "SAFE", category: "Promotion" },
  { source: "SMS", sender: "JD-ICICIB", status: "SAFE", category: "OTP" },
  { source: "SMS", sender: "VM-AMAZON", status: "SAFE", category: "Delivery" },
];

const DAY = 24 * 60 * 60 * 1000;

export async function ensureDemoHistory(): Promise<void> {
  try {
    const seeded = await AsyncStorage.getItem(K_DEMO_SEED);
    if (seeded === "1") return;
    const existing = await loadHistory();
    if (existing.length > 0) {
      await AsyncStorage.setItem(K_DEMO_SEED, "1");
      return;
    }
    const now = Date.now();
    const entries: HistoryEntry[] = [];
    for (let i = 0; i < 60; i++) {
      const tpl = DEMO_TEMPLATES[i % DEMO_TEMPLATES.length];
      const ageDays = Math.floor((i / 60) * 90) + Math.random() * 1.5;
      entries.push({
        ...tpl,
        id: `demo-${i}`,
        scannedAt: now - ageDays * DAY - Math.floor(Math.random() * DAY),
      });
    }
    entries.sort((a, b) => b.scannedAt - a.scannedAt);
    await AsyncStorage.setItem(K_HISTORY, JSON.stringify(entries));
    await AsyncStorage.setItem(K_DEMO_SEED, "1");
  } catch {
    /* noop */
  }
}

export async function loadBlocked(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(K_BLOCKED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addBlocked(sender: string): Promise<string[]> {
  const list = await loadBlocked();
  if (list.includes(sender)) return list;
  const next = [sender, ...list].slice(0, 200);
  await AsyncStorage.setItem(K_BLOCKED, JSON.stringify(next));
  return next;
}

export async function loadSeenSms(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(K_SEEN_SMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveSeenSms(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(K_SEEN_SMS, JSON.stringify(ids.slice(0, 1000)));
}

export async function loadBgEnabled(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(K_BG_ENABLED);
  return raw === "1";
}

export async function setBgEnabled(on: boolean): Promise<void> {
  await AsyncStorage.setItem(K_BG_ENABLED, on ? "1" : "0");
}

export function extractAmount(text: string): number | undefined {
  const m = text.match(
    /(?:₹|Rs\.?|INR)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k|thousand|lakh|lac|cr|crore)?/i,
  );
  if (!m) return undefined;
  let n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const unit = (m[2] ?? "").toLowerCase();
  if (unit === "k" || unit === "thousand") n *= 1_000;
  else if (unit === "lakh" || unit === "lac") n *= 1_00_000;
  else if (unit === "cr" || unit === "crore") n *= 1_00_00_000;
  return Math.round(n);
}
