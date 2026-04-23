import { Linking, Platform } from "react-native";

export const REPORT_TARGETS = [
  {
    id: "sancharsaathi",
    label: "Chakshu — Sanchar Saathi",
    desc: "Report fraud SMS, calls & WhatsApp (DoT, Govt of India)",
    url: "https://sancharsaathi.gov.in/sfc/",
  },
  {
    id: "cybercrime",
    label: "cybercrime.gov.in",
    desc: "National Cyber Crime Reporting Portal",
    url: "https://cybercrime.gov.in/",
  },
  {
    id: "1930",
    label: "Call 1930",
    desc: "Cyber Helpline (India) — money lost to fraud",
    url: "tel:1930",
  },
  {
    id: "1909",
    label: "Forward to 1909",
    desc: "Report unsolicited commercial SMS to TRAI",
    url: "sms:1909",
  },
] as const;

export async function openReport(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    /* noop */
  }
}

export async function openBlockSender(sender: string): Promise<void> {
  if (Platform.OS === "android") {
    const num = sender.replace(/[^+\d]/g, "");
    if (num) {
      try {
        await Linking.openURL(`tel:${num}`);
        return;
      } catch {
        /* noop */
      }
    }
  }
}
