# Select & Translate

A Chrome/Edge extension: select any text on a page to translate it into a
language you pick, and hear either the original or translated text read
aloud.

## Load it in Chrome/Edge

1. Unzip this folder somewhere permanent (don't delete it after loading — Chrome reads the files live).
2. Go to `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `select-translate-extension` folder.
5. Click the extension icon in your toolbar to open the popup.

## Set it up

1. Toggle **Enabled**.
2. Pick your target language from the dropdown.
3. Under **Read-aloud voice**, choose:
   - **Browser built-in (free, unlimited)** — the default. Uses your browser/OS's own text-to-speech engine. No account, no API key, no character limits. Quality is more robotic than ElevenLabs but it's completely free.
   - **ElevenLabs (needs paid API plan)** — much more natural-sounding voices, but ElevenLabs' free tier blocks *all* Voice Library voices from being used via the API (even ones bookmarked to "My Voices"). This only works reliably on a paid ElevenLabs plan (Starter, ~$5/mo). If you pick this, paste your API key and, optionally, a voice ID.

## Use it

- Select text on any webpage.
- A small toolbar pops up with two buttons:
  - 🌐 **Translate** — shows the translated text in a box, with its own 🔊 button to hear *that* translation read aloud (read in your chosen target language).
  - 🔊 **Read aloud** — reads the original selected text aloud directly (using the browser's default voice, since the source language isn't detected client-side).

## Notes on the services used

- **Translation**: uses Google's public translate endpoint (no API key, no signup, auto-detects source language). It has soft rate limits — very heavy rapid-fire use could get temporarily throttled.
- **Read aloud (browser engine)**: uses the Web Speech API (`speechSynthesis`), built into Chrome/Edge. Available voices/languages depend on what's installed on your OS — Windows, macOS, and ChromeOS all ship with a decent range out of the box.
- **Read aloud (ElevenLabs)**: uses your ElevenLabs API key and the `eleven_multilingual_v2` model. Requires a paid plan to use any Voice Library voice via the API.

## Files

- `manifest.json` — extension config (Manifest V3)
- `background.js` — service worker; makes the translation & ElevenLabs TTS network calls
- `content.js` / `content.css` — injected into every page; shows the selection toolbar, result box, and drives both TTS engines
- `popup.html` / `popup.css` / `popup.js` — the settings popup
