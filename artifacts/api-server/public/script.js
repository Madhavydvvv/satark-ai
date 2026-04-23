const $ = (s) => document.querySelector(s);
const input = $("#input");
const scanBtn = $("#scanBtn");
const fabScan = $("#fabScan");
const sampleBtn = $("#sampleBtn");
const clearBtn = $("#clearBtn");
const ringFill = $("#ringFill");
const scanIcon = $("#scanIcon");
const dialLabel = $("#dialLabel");
const banner = $("#banner");
const bannerText = $("#bannerText");
const statScanned = $("#statScanned");
const statThreats = $("#statThreats");
const lastScanTime = $("#lastScanTime");
const recentList = $("#recentList");
const alertDot = $("#alertDot");
const catsEl = $("#cats");

const CATEGORY_LABEL = {
  UPI: "UPI",
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  EMAIL: "Email",
  LINK: "Link",
  OTHER: "Other",
};

const CATEGORY_PLACEHOLDER = {
  UPI: "Paste a UPI request, payment SMS, or QR caption...",
  WHATSAPP: "Paste the WhatsApp message you received...",
  SMS: "Paste the SMS text and sender ID if you have it...",
  EMAIL: "Paste the email subject/body, including the sender...",
  LINK: "Paste a suspicious URL...",
  OTHER: "Paste a message, link, or email to scan...",
};

const SAMPLES = {
  UPI: [
    "Hello sir, I sent you ₹2000 by mistake. Please scan this QR and enter UPI PIN to receive the refund. urgent please.",
    "PAYTM-KYC: Your KYC will expire today. Approve the collect request from kyc-update@upi to keep account active.",
  ],
  WHATSAPP: [
    "Hi dad, this is my new number — I dropped my phone. Please send ₹15,000 to this UPI ID urgently, will explain later.",
    "+44 7700 900123: Hello! We have a part-time job paying ₹3000/day for liking YouTube videos. Reply YES to start.",
  ],
  SMS: [
    "Dear customer, your SBI account will be blocked today. Update KYC immediately at http://sbi-kyc.in/verify or call 9876543210.",
    "Your parcel is on hold due to incomplete address. Update now: http://bit.ly/india-post-x",
  ],
  EMAIL: [
    "From: support@arnazon-billing.com\nSubject: Your order #283-1827 has been charged ₹49,999. If you did not authorize this purchase, click here within 24 hours to cancel: http://amzn-refund.tk/cancel",
    "From: it-helpdesk@yourcompany.co\nSubject: Password expires today. Verify at https://yourcompany.password-portal.net or your account will be locked.",
  ],
  LINK: [
    "https://www.app1e-id-secure.com/login?ref=verify",
    "http://192.168.45.10:8080/google-drive/share?file=invoice.pdf",
  ],
  OTHER: [
    "URGENT: Your bank account has been suspended. Verify within 24h by clicking http://bit.ly/secure-verify-now and entering your OTP.",
    "Hey, just confirming dinner at 7pm on Sunday — let me know!",
  ],
};

const RING_LEN = 578;

const STATUS_LABEL = {
  SAFE: "Safe",
  SUSPICIOUS: "Suspicious",
  SCAM: "Scam",
};

const BANNER_TEXT = {
  SAFE: "All clear! No threats detected",
  SUSPICIOUS: "Be careful — possible threat detected",
  SCAM: "Scam detected! Do not engage",
};

let activeCategory = "OTHER";

/* ---------- Dial ticks ---------- */
function buildTicks() {
  const ticks = document.getElementById("ticks");
  const cx = 130, cy = 130;
  const rOuter = 118, rInner = 110, rMajor = 106;
  let html = "";
  const total = 60;
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const r1 = isMajor ? rMajor : rInner;
    const x1 = cx + r1 * Math.cos(angle);
    const y1 = cy + r1 * Math.sin(angle);
    const x2 = cx + rOuter * Math.cos(angle);
    const y2 = cy + rOuter * Math.sin(angle);
    html += `<line class="tick ${isMajor ? "major" : ""}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  const labels = [
    { v: 0, deg: -90 },
    { v: 25, deg: 0 },
    { v: 50, deg: 90 },
    { v: 75, deg: 180 },
  ];
  for (const { v, deg } of labels) {
    const a = (deg * Math.PI) / 180;
    const r = 96;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a) + 3;
    html += `<text class="tick-num" text-anchor="middle" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${v}</text>`;
  }
  ticks.innerHTML = html;
}

function setRing(percent) {
  ringFill.style.strokeDashoffset = String(RING_LEN - (RING_LEN * percent) / 100);
}

/* ---------- State ---------- */
const STORAGE_KEY = "scamshield.recent.v2";

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveRecent(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 10)));
}

function timeAgo(ts) {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} hr ago`;
  return `${Math.floor(sec / 86400)} d ago`;
}

function refreshRecent() {
  const items = loadRecent();
  statScanned.textContent = String(items.length);
  const threats = items.filter((i) => i.status !== "SAFE").length;
  statThreats.textContent = String(threats);

  if (items.length) {
    lastScanTime.textContent = timeAgo(items[0].at);
    alertDot.classList.toggle("hidden", threats === 0);
    setBanner(items[0].status);
  } else {
    lastScanTime.textContent = "—";
    alertDot.classList.add("hidden");
    setBanner("SAFE");
  }

  recentList.innerHTML = "";
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No scans yet — paste something above to start.";
    recentList.appendChild(li);
    return;
  }
  for (const item of items) {
    const li = document.createElement("li");
    li.className = "scan-item";
    const cls = item.status.toLowerCase();
    const initial = item.status === "SAFE" ? "✓" : item.status === "SUSPICIOUS" ? "!" : "⚠";
    li.innerHTML = `
      <div class="scan-icon-mini ${cls}">${initial}</div>
      <div class="scan-text">
        <div class="preview"></div>
        <div class="when"><span class="cat-tag"></span><span class="when-text"></span></div>
      </div>
      <span class="badge ${cls}">${STATUS_LABEL[item.status]}</span>
    `;
    li.querySelector(".preview").textContent = item.preview;
    li.querySelector(".cat-tag").textContent = CATEGORY_LABEL[item.category] || "Other";
    li.querySelector(".when-text").textContent = `${timeAgo(item.at)} · ${item.confidence}%`;
    recentList.appendChild(li);
  }
}

function setBanner(status) {
  banner.className = `banner ${status.toLowerCase()}`;
  bannerText.textContent = BANNER_TEXT[status] ?? BANNER_TEXT.SAFE;
}

function setIconState(state) {
  scanIcon.className = `scan-icon ${state}`;
}

function selectCategory(cat) {
  activeCategory = cat;
  for (const btn of catsEl.querySelectorAll(".cat")) {
    btn.dataset.active = btn.dataset.cat === cat ? "true" : "false";
  }
  input.placeholder = CATEGORY_PLACEHOLDER[cat] || CATEGORY_PLACEHOLDER.OTHER;
}

/* ---------- Scan ---------- */
let scanning = false;

async function scan() {
  if (scanning) return;
  const text = input.value.trim();
  if (!text) {
    dialLabel.textContent = "Paste a message first";
    return;
  }

  scanning = true;
  scanBtn.classList.add("loading");
  scanBtn.disabled = true;
  setIconState("scanning idle");
  dialLabel.textContent = `Scanning ${CATEGORY_LABEL[activeCategory]}…`;

  let pct = 0;
  setRing(0);
  const ringTimer = setInterval(() => {
    pct = Math.min(85, pct + 7);
    setRing(pct);
  }, 200);

  try {
    const res = await fetch("/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, category: activeCategory }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");

    const status = data.status;
    const confidence = Math.max(0, Math.min(100, data.confidence ?? 0));
    const reasons = Array.isArray(data.reasons) ? data.reasons : [];

    clearInterval(ringTimer);
    setRing(confidence);
    setIconState(status.toLowerCase());
    dialLabel.textContent = `${STATUS_LABEL[status]} · ${confidence}%`;

    const items = loadRecent();
    items.unshift({
      status,
      confidence,
      reasons,
      category: activeCategory,
      preview: text.slice(0, 80),
      at: Date.now(),
    });
    saveRecent(items);
    refreshRecent();
    input.value = "";
  } catch (err) {
    clearInterval(ringTimer);
    setRing(0);
    setIconState("idle");
    dialLabel.textContent = err.message || "Something went wrong";
  } finally {
    scanning = false;
    scanBtn.classList.remove("loading");
    scanBtn.disabled = false;
  }
}

/* ---------- Wire ---------- */
buildTicks();
selectCategory("OTHER");
refreshRecent();
setRing(0);

scanBtn.addEventListener("click", scan);
fabScan.addEventListener("click", () => {
  input.focus();
  scan();
});
sampleBtn.addEventListener("click", () => {
  const list = SAMPLES[activeCategory] || SAMPLES.OTHER;
  input.value = list[Math.floor(Math.random() * list.length)];
  input.focus();
});
clearBtn.addEventListener("click", () => {
  saveRecent([]);
  setRing(0);
  setIconState("idle");
  dialLabel.textContent = "Tap to Scan";
  refreshRecent();
});
catsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".cat");
  if (btn) selectCategory(btn.dataset.cat);
});
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") scan();
});

setInterval(refreshRecent, 30000);
