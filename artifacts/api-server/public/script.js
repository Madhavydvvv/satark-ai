const $ = (sel) => document.querySelector(sel);
const input = $("#input");
const analyzeBtn = $("#analyzeBtn");
const sampleBtn = $("#sampleBtn");
const result = $("#result");
const count = $("#count");

const SAMPLES = [
  "URGENT: Your bank account has been suspended due to suspicious activity. Verify your identity within 24 hours by clicking http://bit.ly/secure-verify-now and entering your OTP, or your account will be permanently closed.",
  "Congratulations! You've won a $1,000 Amazon gift card. Claim now at http://amzn-prizes.tk before it expires in 1 hour.",
  "Hey, it's mom. Just confirming dinner at 7pm on Sunday — let me know if that still works!",
];

const ICON = {
  SAFE: "Safe",
  SUSPICIOUS: "Suspicious",
  SCAM: "Scam",
};

function setLoading(on) {
  analyzeBtn.classList.toggle("loading", on);
  analyzeBtn.disabled = on;
  if (on) {
    result.className = "result";
    result.innerHTML =
      '<div class="skeleton"><span class="spin"></span> Analyzing message…</div>';
    result.classList.remove("hidden");
  }
}

function showError(msg) {
  result.className = "result";
  result.innerHTML = `<div class="error">${msg}</div>`;
  result.classList.remove("hidden");
}

function render({ status, confidence, reasons }) {
  const cls = status.toLowerCase();
  result.className = `result ${cls}`;
  result.innerHTML = `
    <div class="result-head">
      <div class="status"><span class="dot"></span><span class="status-text"></span></div>
      <div class="confidence">Confidence <b><span class="conf-val"></span>%</b></div>
    </div>
    <div class="bar-track"><div class="bar-fill"></div></div>
    <p class="reasons-label">Why</p>
    <ul class="reasons"></ul>
  `;

  result.querySelector(".status-text").textContent = ICON[status] ?? status;
  result.querySelector(".conf-val").textContent = String(confidence);

  // Animate the bar after a tick
  requestAnimationFrame(() => {
    result.querySelector(".bar-fill").style.width = `${confidence}%`;
  });

  const ul = result.querySelector(".reasons");
  const list = reasons && reasons.length ? reasons : ["No specific reasons provided."];
  list.forEach((r, i) => {
    const li = document.createElement("li");
    li.textContent = r;
    li.style.animationDelay = `${i * 60}ms`;
    ul.appendChild(li);
  });

  result.classList.remove("hidden");
}

async function analyze() {
  const text = input.value.trim();
  if (!text) {
    showError("Please paste a message or link to analyze.");
    return;
  }

  setLoading(true);
  try {
    const res = await fetch("/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    render({
      status: data.status,
      confidence: data.confidence ?? 0,
      reasons: data.reasons ?? [],
    });
  } catch (err) {
    showError(err.message || "Something went wrong.");
  } finally {
    setLoading(false);
  }
}

function updateCount() {
  count.textContent = String(input.value.length);
}

analyzeBtn.addEventListener("click", analyze);
sampleBtn.addEventListener("click", () => {
  const sample = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
  input.value = sample;
  updateCount();
  input.focus();
});
input.addEventListener("input", updateCount);
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") analyze();
});

updateCount();
