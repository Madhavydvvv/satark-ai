export type ScamExample = {
  id: string;
  label: string;
  category: "UPI" | "WHATSAPP" | "SMS" | "EMAIL" | "LINK" | "OTHER";
  language: "en" | "hi" | "hinglish";
  text: string;
};

export const EXAMPLES: ScamExample[] = [
  {
    id: "upi-collect",
    label: "UPI 'receive ₹5,000'",
    category: "UPI",
    language: "en",
    text: "Hi, I sent you ₹5,000 by mistake on PhonePe. To receive the refund, please approve this collect request and enter your UPI PIN: pay@okhdfcbank ₹5000. Please do it fast, my mother is in hospital.",
  },
  {
    id: "fake-job-wa",
    label: "WhatsApp part-time job",
    category: "WHATSAPP",
    language: "en",
    text: "Hello, I am Priya from Amazon HR. We are hiring for a part-time work-from-home job. Earn ₹3,000–₹8,000 daily by liking YouTube videos. Send 'YES' to register and join our Telegram group: https://t.me/amzn-jobs-in",
  },
  {
    id: "otp-forward",
    label: "OTP forwarding",
    category: "SMS",
    language: "hinglish",
    text: "Beta main tumhare papa ka dost hu, mera phone band ho gaya. Ek OTP aaya hoga 6 digit ka, please mujhe forward kar do urgent hai bank ka kaam hai.",
  },
  {
    id: "courier-kyc",
    label: "Fake courier KYC",
    category: "SMS",
    language: "en",
    text: "[IndiaPost] Your parcel is held due to incomplete address. Update KYC within 12 hours to avoid return: http://indiapost-kyc-verify.top/track?id=IN8821 . -IPST",
  },
  {
    id: "lottery-win",
    label: "KBC lottery win",
    category: "WHATSAPP",
    language: "hinglish",
    text: "Congratulations! Aap KBC lottery 2025 me 25,00,000 rupay jeet gaye hain. Apna prize claim karne ke liye Manager Rana Pratap Singh ko WhatsApp kare +92 332 4456789 aur 6500 rs processing fee bhejo.",
  },
  {
    id: "investment-tip",
    label: "Stock tip group",
    category: "WHATSAPP",
    language: "en",
    text: "🚀 SEBI registered group. Yesterday our VIP members made 312% in BANKNIFTY. Today's sure shot Mahindra & Mahindra target 3450, stoploss 3380, GUARANTEED. Join VIP for ₹999 only. Limited 5 seats. Pay here: gpay 9876543210@ybl",
  },
  {
    id: "new-number",
    label: "'New number, it's me'",
    category: "WHATSAPP",
    language: "en",
    text: "Hi dad, this is my new number, please save it and delete the old one. I dropped my phone in water. I'm in a meeting and urgently need to pay a vendor ₹38,500 — can you transfer it now? I'll return it tonight.",
  },
  {
    id: "bank-link-sms",
    label: "Bank account block SMS",
    category: "SMS",
    language: "hi",
    text: "प्रिय ग्राहक, आपका SBI खाता आज ब्लॉक कर दिया जाएगा क्योंकि PAN अपडेट नहीं है। तुरंत यहाँ अपडेट करें: http://sbi-yono-update.in-secure.click/login",
  },
  {
    id: "refund-cashback",
    label: "Flipkart cashback bait",
    category: "EMAIL",
    language: "en",
    text: "From: rewards@flipkart-bigbillion.shop\nSubject: Congrats! ₹7,499 cashback approved\n\nDear Customer, you have been selected as one of 50 winners in the Flipkart Big Billion Day. Click the link below within 30 minutes and pay ₹49 verification fee to unlock your cashback: http://bit.ly/fk-cashback-claim",
  },
  {
    id: "benign-otp-alert",
    label: "Genuine OTP alert (control)",
    category: "SMS",
    language: "en",
    text: "123456 is your OTP for HDFC Bank NetBanking login. Valid for 10 mins. Do NOT share this OTP with anyone, including bank staff. -HDFCBK",
  },
];
