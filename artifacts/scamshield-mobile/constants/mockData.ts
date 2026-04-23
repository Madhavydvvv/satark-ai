export type Source = "SMS" | "CALL" | "UPI" | "EMAIL";

export type ScanItem = {
  id: string;
  source: Source;
  title: string;
  subtitle: string;
  time: string;
  text: string;
  category: "SMS" | "UPI" | "OTHER";
};

export const MOCK_ITEMS: ScanItem[] = [
  {
    id: "sms-1",
    source: "SMS",
    title: "VK-INDPST",
    subtitle: "Your parcel is held due to incomplete address. Update KYC...",
    time: "10:42 AM",
    text: "[IndiaPost] Your parcel is held due to incomplete address. Update KYC within 12 hours to avoid return: http://indiapost-kyc-verify.top/track?id=IN8821 . -IPST",
    category: "SMS",
  },
  {
    id: "sms-2",
    source: "SMS",
    title: "HDFCBK",
    subtitle: "123456 is your OTP for HDFC Bank NetBanking login...",
    time: "10:21 AM",
    text: "123456 is your OTP for HDFC Bank NetBanking login. Valid for 10 mins. Do NOT share this OTP with anyone, including bank staff. -HDFCBK",
    category: "SMS",
  },
  {
    id: "sms-3",
    source: "SMS",
    title: "+91 99887 12345",
    subtitle: "प्रिय ग्राहक, आपका SBI खाता आज ब्लॉक कर दिया जाएगा...",
    time: "Yesterday",
    text: "प्रिय ग्राहक, आपका SBI खाता आज ब्लॉक कर दिया जाएगा क्योंकि PAN अपडेट नहीं है। तुरंत यहाँ अपडेट करें: http://sbi-yono-update.in-secure.click/login",
    category: "SMS",
  },
  {
    id: "sms-4",
    source: "SMS",
    title: "BZ-AMAZON",
    subtitle: "Order #402-99 shipped. Track at amazon.in/track ...",
    time: "Yesterday",
    text: "Hi! Your Amazon order #402-9981732 has shipped and will arrive Tuesday. Track at amazon.in/track. Reply STOP to opt out.",
    category: "SMS",
  },
  {
    id: "sms-5",
    source: "SMS",
    title: "VM-FLPKRT",
    subtitle: "Congrats! ₹7,499 cashback approved. Click within 30 min...",
    time: "Mon",
    text: "Congrats! Flipkart Big Billion: ₹7,499 cashback APPROVED for you. Pay ₹49 verification fee within 30 mins to unlock: http://bit.ly/fk-cashback-claim",
    category: "SMS",
  },
  {
    id: "call-1",
    source: "CALL",
    title: "+92 332 4456789 🇵🇰",
    subtitle: "Missed call · International",
    time: "11:08 AM",
    text: "Phone call missed from international number +92 332 4456789 (Pakistan). Duration: 0s. Is this number associated with scam, fraud, fake job offers, OTP theft, or impersonation common in India?",
    category: "OTHER",
  },
  {
    id: "call-2",
    source: "CALL",
    title: "+234 802 5567 219 🇳🇬",
    subtitle: "Missed call · International",
    time: "Yesterday",
    text: "Phone call missed from international number +234 802 5567 219 (Nigeria). Duration: 0s. Is this number associated with scam, fraud, fake job offers, OTP theft, or impersonation common in India?",
    category: "OTHER",
  },
  {
    id: "call-3",
    source: "CALL",
    title: "Mom",
    subtitle: "+91 98765 43210 · 6m 52s",
    time: "9:30 AM",
    text: "Phone call incoming from contact 'Mom' (+91 98765 43210). Duration: 412s. Saved contact, normal duration call.",
    category: "OTHER",
  },
  {
    id: "upi-1",
    source: "UPI",
    title: "rapidrefund.support@okhdfcbank",
    subtitle: "Collect ₹5,000 — 'Refund for wrong txn'",
    time: "Just now",
    text: "UPI Collect Request: rapidrefund.support@okhdfcbank wants ₹5,000 from you. Note: 'Refund for wrong txn — approve to receive ₹5,000'. Approve and enter UPI PIN to receive.",
    category: "UPI",
  },
  {
    id: "upi-2",
    source: "UPI",
    title: "kbc-prize2025@ybl",
    subtitle: "Pay ₹6,500 — 'KBC lottery processing fee'",
    time: "10:14 AM",
    text: "UPI Pay Request to kbc-prize2025@ybl for ₹6,500. Note: 'KBC lottery processing fee — claim ₹25,00,000 prize'. Pay now.",
    category: "UPI",
  },
  {
    id: "upi-3",
    source: "UPI",
    title: "swiggy@axisbank",
    subtitle: "Pay ₹348 — 'Order #SW9912 Biryani Blues'",
    time: "Yesterday",
    text: "UPI Pay Request to swiggy@axisbank for ₹348. Note: 'Order #SW9912 — Biryani Blues'.",
    category: "UPI",
  },
  {
    id: "upi-4",
    source: "UPI",
    title: "sebi.stock.tips@paytm",
    subtitle: "Collect ₹999 — 'guaranteed 312% return'",
    time: "Mon",
    text: "UPI Collect Request: sebi.stock.tips@paytm wants ₹999 from you. Note: 'VIP Mahindra tip — guaranteed 312% return, 5 seats only'.",
    category: "UPI",
  },
];
