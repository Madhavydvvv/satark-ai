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

const SAMPLES = [
  "URGENT: Your bank account has been suspended due to suspicious activity. Verify your identity within 24 hours by clicking http://bit.ly/secure-verify-now and entering your OTP, or your account will be permanently closed.",
  "Congratulations! You've won a $1,000 Amazon gift card. Claim now at http://amzn-prizes.tk before it expires in 1 hour.",
  "Hey! Just confirming dinner at 7pm on Sunday — let me know if that still works.",
];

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

/* ---------- Dial ticks ---------- */
function buildTicks() {
  const ticks = document.getElementById("ticks");
  const cx = 130,
    cy = 130;
  const rOuter = 118,
    rInner = 110,
    rMajor = 106;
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
    html += `<line class="tick ${isMajor ? "major" : ""}" x1="${x1.toFixed(
      1,
    )}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  // numbers at 0, 25, 50, 75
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
    html += `<text class="tick-num" text-anchor="middle" x="${x.toFixed(
      1,
    )}" y="${y.toFixed(1)}">${v}</text>`;
  }
  ticks.innerHTML = html;
}

function setRing(percent) {
  const offset = RING_LEN - (RING_LEN * percent) / 100;
  ringFill.style.strokeDashoffset = String(offset);
}

/* ---------- State ---------- */
const STORAGE_KEY = "scamshield.recent.v1";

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
  const totalScanned = items.length;
  const threats = items.filter((i) => i.status !== "SAFE").length;

  statScanned.textContent = String(totalScanned);
  statThreats.textContent = String(threats);

  if (items.length) {
    lastScanTime.textContent = `${timeAgo(items[0].at)}`;
    alertDot.classList.toggle("hidden", threats === 0);
    const last = items[0];
    setBanner(last.status);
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
    const initial =
      item.status === "SAFE" ? "✓" : item.status === "SUSPICIOUS" ? "!" : "⚠";
    li.innerHTML = `
      <div class="scan-icon-mini ${cls}">${initial}</div>
      <div class="scan-text">
        <div class="preview"></div>
        <div class="when"></div>
      </div>
      <span class="badge ${cls}">${STATUS_LABEL[item.status]}</span>
    `;
    li.querySelector(".preview").textContent = item.preview;
    li.querySelector(".when").textContent = `${timeAgo(item.at)} · ${
      item.confidence
    }% confidence`;
    recentList.appendChild(li);
  }
}

function setBanner(status) {
  const cls = status.toLowerCase();
  banner.className = `banner ${cls}`;
  bannerText.textContent = BANNER_TEXT[status] ?? BANNER_TEXT.SAFE;
}

function setIconState(state) {
  scanIcon.className = `scan-icon ${state}`;
}

/* ---------- Scan flow ---------- */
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
  dialLabel.textContent = "Scanning…";

  // Animate ring up while waiting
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
      body: JSON.stringify({ text }),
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
refreshRecent();
setRing(0);

scanBtn.addEventListener("click", scan);
fabScan.addEventListener("click", () => {
  input.focus();
  scan();
});
sampleBtn.addEventListener("click", () => {
  const sample = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
  input.value = sample;
  input.focus();
});
clearBtn.addEventListener("click", () => {
  saveRecent([]);
  setRing(0);
  setIconState("idle");
  dialLabel.textContent = "Tap to Scan";
  refreshRecent();
});
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") scan();
});

// Refresh "time ago" labels every 30s
setInterval(refreshRecent, 30000);
