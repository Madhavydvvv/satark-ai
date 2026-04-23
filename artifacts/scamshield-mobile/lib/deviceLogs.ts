import { PermissionsAndroid, Platform } from "react-native";
import type { ScanItem, Source } from "@/constants/mockData";

let SmsAndroid: any = null;
let CallLogs: any = null;
if (Platform.OS === "android") {
  try {
    SmsAndroid = require("react-native-get-sms-android");
  } catch {
    SmsAndroid = null;
  }
  try {
    CallLogs = require("react-native-call-log").default ?? require("react-native-call-log");
  } catch {
    CallLogs = null;
  }
}

export const deviceLogsAvailable = Platform.OS === "android" && !!(SmsAndroid || CallLogs);

export type DevicePermissions = {
  sms: boolean;
  calls: boolean;
};

export async function checkPermissions(): Promise<DevicePermissions> {
  if (Platform.OS !== "android") return { sms: false, calls: false };
  try {
    const sms = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
    const calls = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
    );
    return { sms, calls };
  } catch {
    return { sms: false, calls: false };
  }
}

export async function requestPermissions(): Promise<DevicePermissions> {
  if (Platform.OS !== "android") return { sms: false, calls: false };
  try {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
    ]);
    return {
      sms: granted[PermissionsAndroid.PERMISSIONS.READ_SMS] === "granted",
      calls: granted[PermissionsAndroid.PERMISSIONS.READ_CALL_LOG] === "granted",
    };
  } catch {
    return { sms: false, calls: false };
  }
}

type RawSms = {
  _id?: number;
  address?: string;
  body?: string;
  date?: number;
};

function getRecentSms(limit = 20): Promise<RawSms[]> {
  if (!SmsAndroid) return Promise.resolve([]);
  return new Promise((resolve) => {
    const filter = JSON.stringify({ box: "inbox", maxCount: limit });
    SmsAndroid.list(
      filter,
      (_err: string) => resolve([]),
      (_count: number, smsList: string) => {
        try {
          const parsed = JSON.parse(smsList);
          resolve(Array.isArray(parsed) ? parsed : []);
        } catch {
          resolve([]);
        }
      },
    );
  });
}

type RawCall = {
  phoneNumber?: string;
  name?: string;
  type?: string;
  duration?: number | string;
  timestamp?: number | string;
  dateTime?: string;
};

async function getRecentCalls(limit = 20): Promise<RawCall[]> {
  if (!CallLogs) return [];
  try {
    const list = await CallLogs.load(limit);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function shortenSender(address?: string): string {
  if (!address) return "Unknown";
  return address.length > 18 ? address.slice(0, 18) + "…" : address;
}

function buildCallText(c: RawCall): string {
  const number = c.phoneNumber ?? "Unknown";
  const named = c.name ? ` (saved as '${c.name}')` : "";
  const dur =
    typeof c.duration === "string" ? Number(c.duration) : (c.duration ?? 0);
  const type = c.type ?? "INCOMING";
  return `Phone call ${type.toLowerCase()} from ${number}${named}. Duration: ${dur}s. Is this number associated with scam, fraud, fake job offers, OTP theft, or impersonation common in India?`;
}

export async function loadDeviceItems(limit = 12): Promise<ScanItem[]> {
  if (Platform.OS !== "android") return [];
  const [smsList, calls] = await Promise.all([
    getRecentSms(Math.ceil(limit / 2)),
    getRecentCalls(Math.ceil(limit / 2)),
  ]);

  const smsItems: ScanItem[] = smsList.map((s, i) => ({
    id: `sms-${s._id ?? i}-${s.date ?? i}`,
    source: "SMS" as Source,
    title: shortenSender(s.address),
    subtitle: (s.body ?? "").slice(0, 80),
    time: s.date ? new Date(s.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
    text: s.body ?? "",
    category: "SMS",
  }));

  const callItems: ScanItem[] = calls.map((c, i) => ({
    id: `call-${c.timestamp ?? i}-${i}`,
    source: "CALL" as Source,
    title: c.name || c.phoneNumber || "Unknown",
    subtitle: `${c.type ?? "INCOMING"} · ${c.phoneNumber ?? "Unknown"}`,
    time: c.dateTime ?? (c.timestamp ? new Date(Number(c.timestamp)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""),
    text: buildCallText(c),
    category: "OTHER",
  }));

  return [...smsItems, ...callItems].slice(0, limit);
}
