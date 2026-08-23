// content.js — runs on every page

let settings = {
  enabled: false,
  targetLang: "es",
  ttsEngine: "browser", // "browser" (free, built-in) or "elevenlabs" (paid API key)
  apiKey: "",
  voiceId: ""
};

// Maps our language dropdown codes to BCP-47 tags the browser's speechSynthesis
// engine expects, so it can pick a matching installed voice.
const BCP47_MAP = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-PT",
  ru: "ru-RU",
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  ko: "ko-KR",
  ar: "ar-SA",
  hi: "hi-IN",
  ur: "ur-PK",
  tr: "tr-TR",
  nl: "nl-NL",
  pl: "pl-PL",
  sv: "sv-SE",
  vi: "vi-VN",
  th: "th-TH",
  id: "id-ID",
  el: "el-GR",
  he: "he-IL",
  bn: "bn-BD",
  fa: "fa-IR",
  uk: "uk-UA",
  ro: "ro-RO",
  cs: "cs-CZ",
  hu: "hu-HU",
  fi: "fi-FI",
  da: "da-DK"
};

chrome.storage.local.get(
  { enabled: false, targetLang: "es", ttsEngine: "browser", apiKey: "", voiceId: "" },
  (result) => {
    settings = result;
  }
);

chrome.storage.onChanged.addListener((changes) => {
  for (const key in changes) {
    settings[key] = changes[key].newValue;
  }
});

let toolbar = null;
let resultBox = null;

document.addEventListener("mouseup", (e) => {
  if (toolbar && toolbar.contains(e.target)) return;
  if (resultBox && resultBox.contains(e.target)) return;

  // small delay so window.getSelection() reflects the final selection
  setTimeout(() => {
    const selection = window.getSelection();
    const text = selection ? selection.toString().trim() : "";

    removeToolbar();
    removeResultBox();

    if (!settings.enabled || !text) return;
    showToolbar(selection, text);
  }, 10);
});

document.addEventListener("mousedown", (e) => {
  if (toolbar && !toolbar.contains(e.target)) removeToolbar();
  if (resultBox && !resultBox.contains(e.target)) removeResultBox();
});

function showToolbar(selection, text) {
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  toolbar = document.createElement("div");
  toolbar.className = "stx-toolbar";
  toolbar.style.top = `${window.scrollY + rect.bottom + 6}px`;
  toolbar.style.left = `${window.scrollX + rect.left}px`;

  const translateBtn = document.createElement("button");
  translateBtn.className = "stx-btn";
  translateBtn.title = "Translate";
  translateBtn.textContent = "🌐";
  translateBtn.onclick = () => handleTranslate(text, rect);

  const readBtn = document.createElement("button");
  readBtn.className = "stx-btn";
  readBtn.title = "Read aloud (original text)";
  readBtn.textContent = "🔊";
  readBtn.onclick = () => handleReadAloud(text, readBtn, null);

  toolbar.appendChild(translateBtn);
  toolbar.appendChild(readBtn);
  document.body.appendChild(toolbar);
}

function removeToolbar() {
  if (toolbar) {
    toolbar.remove();
    toolbar = null;
  }
}

function removeResultBox() {
  if (resultBox) {
    resultBox.remove();
    resultBox = null;
  }
}

function handleTranslate(text, rect) {
  showResultBox(rect, "Translating…");
  chrome.runtime.sendMessage(
    { action: "translate", text, targetLang: settings.targetLang },
    (response) => {
      if (chrome.runtime.lastError) {
        updateResultBox(`Error: ${chrome.runtime.lastError.message}`);
        return;
      }
      if (response && response.success) {
        updateResultBox(response.translatedText, response.translatedText);
      } else {
        updateResultBox(`Error: ${response?.error || "Unknown error"}`);
      }
    }
  );
}

// langCode: BCP-47-ish code to speak the text in (e.g. settings.targetLang for
// translated text). Pass null for the original selection, since its source
// language isn't known client-side — the browser will use its default voice.
function handleReadAloud(text, btnEl, langCode) {
  if (settings.ttsEngine === "elevenlabs") {
    handleReadAloudElevenLabs(text, btnEl);
  } else {
    handleReadAloudBrowser(text, btnEl, langCode);
  }
}

function handleReadAloudBrowser(text, btnEl, langCode) {
  if (!("speechSynthesis" in window)) {
    alert("This browser doesn't support built-in text-to-speech.");
    return;
  }

  window.speechSynthesis.cancel(); // stop anything already playing

  const utterance = new SpeechSynthesisUtterance(text);
  if (langCode) {
    utterance.lang = BCP47_MAP[langCode] || langCode;
  }

  if (btnEl) {
    const originalLabel = btnEl.textContent;
    utterance.onstart = () => {
      btnEl.textContent = "⏸";
    };
    utterance.onend = () => {
      btnEl.textContent = originalLabel;
    };
    utterance.onerror = () => {
      btnEl.textContent = originalLabel;
    };
  }

  window.speechSynthesis.speak(utterance);
}

function handleReadAloudElevenLabs(text, btnEl) {
  const originalLabel = btnEl ? btnEl.textContent : null;
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = "⏳";
  }

  chrome.runtime.sendMessage(
    { action: "tts", text, apiKey: settings.apiKey, voiceId: settings.voiceId },
    (response) => {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = originalLabel;
      }
      if (chrome.runtime.lastError) {
        alert(`Read aloud failed: ${chrome.runtime.lastError.message}`);
        return;
      }
      if (response && response.success) {
        playAudioFromBase64(response.audio);
      } else {
        alert(`Read aloud failed: ${response?.error || "Unknown error"}`);
      }
    }
  );
}

function playAudioFromBase64(base64) {
  const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
  audio.play().catch((err) => alert(`Couldn't play audio: ${err.message}`));
}

function showResultBox(rect, initialText) {
  removeResultBox();
  resultBox = document.createElement("div");
  resultBox.className = "stx-result";
  resultBox.style.top = `${window.scrollY + rect.bottom + 44}px`;
  resultBox.style.left = `${window.scrollX + rect.left}px`;

  const textEl = document.createElement("div");
  textEl.className = "stx-result-text";
  textEl.textContent = initialText;

  const readBtn = document.createElement("button");
  readBtn.className = "stx-btn stx-result-read";
  readBtn.title = "Read translated text aloud";
  readBtn.textContent = "🔊";
  readBtn.style.display = "none";
  readBtn.onclick = () => handleReadAloud(textEl.dataset.translated || "", readBtn, settings.targetLang);

  resultBox.appendChild(textEl);
  resultBox.appendChild(readBtn);
  document.body.appendChild(resultBox);
}

function updateResultBox(displayText, translatedText) {
  if (!resultBox) return;
  const textEl = resultBox.querySelector(".stx-result-text");
  const readBtn = resultBox.querySelector(".stx-result-read");
  textEl.textContent = displayText;
  if (translatedText) {
    textEl.dataset.translated = translatedText;
    readBtn.style.display = "inline-block";
  }
}
