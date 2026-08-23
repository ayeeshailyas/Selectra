const LANGUAGES = [
  ["en", "English"],
  ["es", "Spanish"],
  ["fr", "French"],
  ["de", "German"],
  ["it", "Italian"],
  ["pt", "Portuguese"],
  ["ru", "Russian"],
  ["zh-CN", "Chinese (Simplified)"],
  ["ja", "Japanese"],
  ["ko", "Korean"],
  ["ar", "Arabic"],
  ["hi", "Hindi"],
  ["ur", "Urdu"],
  ["tr", "Turkish"],
  ["nl", "Dutch"],
  ["pl", "Polish"],
  ["sv", "Swedish"],
  ["vi", "Vietnamese"],
  ["th", "Thai"],
  ["id", "Indonesian"],
  ["el", "Greek"],
  ["he", "Hebrew"],
  ["bn", "Bengali"],
  ["fa", "Persian"],
  ["uk", "Ukrainian"],
  ["ro", "Romanian"],
  ["cs", "Czech"],
  ["hu", "Hungarian"],
  ["fi", "Finnish"],
  ["da", "Danish"]
];

const enabledToggle = document.getElementById("enabledToggle");
const enabledLabel = document.getElementById("enabledLabel");
const targetLangSelect = document.getElementById("targetLang");
const ttsEngineSelect = document.getElementById("ttsEngine");
const elevenLabsFields = document.getElementById("elevenLabsFields");
const apiKeyInput = document.getElementById("apiKey");
const voiceIdInput = document.getElementById("voiceId");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");

LANGUAGES.forEach(([code, name]) => {
  const opt = document.createElement("option");
  opt.value = code;
  opt.textContent = name;
  targetLangSelect.appendChild(opt);
});

function updateElevenLabsVisibility() {
  elevenLabsFields.style.display = ttsEngineSelect.value === "elevenlabs" ? "block" : "none";
}

chrome.storage.local.get(
  { enabled: false, targetLang: "es", ttsEngine: "browser", apiKey: "", voiceId: "" },
  (settings) => {
    enabledToggle.checked = settings.enabled;
    enabledLabel.textContent = settings.enabled ? "Enabled" : "Disabled";
    targetLangSelect.value = settings.targetLang;
    ttsEngineSelect.value = settings.ttsEngine;
    apiKeyInput.value = settings.apiKey;
    voiceIdInput.value = settings.voiceId;
    updateElevenLabsVisibility();
  }
);

enabledToggle.addEventListener("change", () => {
  const enabled = enabledToggle.checked;
  enabledLabel.textContent = enabled ? "Enabled" : "Disabled";
  chrome.storage.local.set({ enabled });
});

targetLangSelect.addEventListener("change", () => {
  chrome.storage.local.set({ targetLang: targetLangSelect.value });
});

ttsEngineSelect.addEventListener("change", () => {
  updateElevenLabsVisibility();
  chrome.storage.local.set({ ttsEngine: ttsEngineSelect.value });
});

saveBtn.addEventListener("click", () => {
  chrome.storage.local.set(
    {
      apiKey: apiKeyInput.value.trim(),
      voiceId: voiceIdInput.value.trim()
    },
    () => {
      statusEl.textContent = "Saved!";
      setTimeout(() => (statusEl.textContent = ""), 1500);
    }
  );
});
