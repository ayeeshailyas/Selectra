// background.js — service worker
// Handles two jobs on behalf of the content script:
//  1) Translating selected text (free, no API key, via Google's public gtx endpoint)
//  2) Converting text to speech via the ElevenLabs API (requires user's API key)

const GOOGLE_TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single";
const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // ElevenLabs "Rachel" — multilingual capable

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "translate") {
    translateText(message.text, message.targetLang)
      .then((translatedText) => sendResponse({ success: true, translatedText }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // keep the message channel open for the async response
  }

  if (message.action === "tts") {
    textToSpeech(message.text, message.apiKey, message.voiceId)
      .then((audioBase64) => sendResponse({ success: true, audio: audioBase64 }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function translateText(text, targetLang) {
  const params = new URLSearchParams({
    client: "gtx",
    sl: "auto", // auto-detect source language
    tl: targetLang,
    dt: "t",
    q: text
  });

  const res = await fetch(`${GOOGLE_TRANSLATE_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Translation request failed (status ${res.status})`);
  }

  const data = await res.json();
  // data[0] looks like: [[translatedChunk, originalChunk, ...], [...], ...]
  const translated = data[0].map((chunk) => chunk[0]).join("");
  if (!translated) throw new Error("No translation returned.");
  return translated;
}

async function textToSpeech(text, apiKey, voiceId) {
  if (!apiKey) {
    throw new Error("No ElevenLabs API key set. Add one in the extension popup.");
  }

  const voice = voiceId && voiceId.trim() ? voiceId.trim() : DEFAULT_VOICE_ID;

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      "Accept": "audio/mpeg"
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.75 }
    })
  });

  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.json())?.detail?.message || "";
    } catch (_) {
      /* ignore parse errors */
    }

    if (res.status === 402 && /library voices/i.test(detail)) {
      throw new Error(
        "This voice can't be used on a free ElevenLabs plan. Open the Voice Library in your ElevenLabs dashboard, " +
          'add a voice to "My Voices" (free, 3 slots included), then paste that voice\'s ID into the extension popup.'
      );
    }

    throw new Error(`ElevenLabs error (${res.status})${detail ? ": " + detail : ""}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return arrayBufferToBase64(arrayBuffer);
}

function arrayBufferToBase64(buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
