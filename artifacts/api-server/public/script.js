const input = document.getElementById("input");
const analyzeBtn = document.getElementById("analyzeBtn");
const sampleBtn = document.getElementById("sampleBtn");
const result = document.getElementById("result");

const SAMPLE =
  "URGENT: Your bank account has been suspended due to suspicious activity. Verify your identity within 24 hours by clicking http://bit.ly/secure-verify-now and entering your OTP, or your account will be permanently closed.";

const ICONS = {
  Safe: "✅",
  Suspicious: "⚠️",
  Scam: "❌",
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
    <p class="explanation">${msg}</p>
  `;
  result.classList.remove("hidden");
}

function showResult(status, explanation) {
  const cls = status.toLowerCase();
  const icon = ICONS[status] || "⚠️";
  result.className = `result ${cls}`;
  result.innerHTML = `
    <div class="status">${icon} ${status}</div>
    <p class="explanation"></p>
  `;
  result.querySelector(".explanation").textContent = explanation;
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
    showResult(data.status, data.explanation);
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
