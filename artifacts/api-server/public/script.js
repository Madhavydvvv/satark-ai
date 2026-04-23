const input = document.getElementById("input");
const analyzeBtn = document.getElementById("analyzeBtn");
const sampleBtn = document.getElementById("sampleBtn");
const result = document.getElementById("result");

const SAMPLE =
  "URGENT: Your bank account has been suspended due to suspicious activity. Verify your identity within 24 hours by clicking http://bit.ly/secure-verify-now and entering your OTP, or your account will be permanently closed.";

const ICONS = {
  SAFE: "✅",
  SUSPICIOUS: "⚠️",
  SCAM: "❌",
};

function showLoading() {
  result.className = "result";
  result.innerHTML = `
    <div class="loading-card">
      <span class="spinner"></span>
      <span>Analyzing with ScamShield AI...</span>
    </div>
  `;
  result.classList.remove("hidden");
}

function showError(msg) {
  result.className = "result suspicious";
  result.innerHTML = `
    <div class="status">⚠️ Error</div>
    <p class="explanation"></p>
  `;
  result.querySelector(".explanation").textContent = msg;
  result.classList.remove("hidden");
}

function showResult(status, confidence, reasons) {
  const cls = status.toLowerCase();
  const icon = ICONS[status] || "⚠️";
  result.className = `result ${cls}`;
  result.innerHTML = `
    <div class="status-row">
      <div class="status">${icon} <span class="status-text"></span></div>
      <div class="confidence"><span class="conf-label">Confidence</span> <span class="conf-value"></span></div>
    </div>
    <div class="conf-bar"><div class="conf-fill"></div></div>
    <div class="reasons-label">Reasons</div>
    <ul class="reasons"></ul>
  `;
  result.querySelector(".status-text").textContent = status;
  result.querySelector(".conf-value").textContent = `${confidence}%`;
  result.querySelector(".conf-fill").style.width = `${confidence}%`;
  const ul = result.querySelector(".reasons");
  if (!reasons.length) {
    const li = document.createElement("li");
    li.textContent = "No specific reasons provided.";
    ul.appendChild(li);
  } else {
    for (const r of reasons) {
      const li = document.createElement("li");
      li.textContent = r;
      ul.appendChild(li);
    }
  }
  result.classList.remove("hidden");
}

async function analyze() {
  const text = input.value.trim();
  if (!text) {
    showError("Please paste a message or link to analyze.");
    return;
  }

  analyzeBtn.disabled = true;
  showLoading();

  try {
    const res = await fetch("/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Request failed");
    }
    showResult(data.status, data.confidence ?? 0, data.reasons ?? []);
  } catch (err) {
    showError(err.message || "Something went wrong.");
  } finally {
    analyzeBtn.disabled = false;
  }
}

analyzeBtn.addEventListener("click", analyze);
sampleBtn.addEventListener("click", () => {
  input.value = SAMPLE;
  input.focus();
});
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") analyze();
});
