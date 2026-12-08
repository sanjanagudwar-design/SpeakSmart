# SpeakSmart 🎙️

> **Your AI English coach** — A voice-first English speaking coach for Indian learners, bridging daily spoken fluency, clean pronunciation, and practical vocabulary from your native language.

[![License: MIT](https://img.shields.io/badge/License-MIT-12A06B.svg)](./LICENSE)
[![Stack: Vanilla ESM](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20ES%20Modules-0B2545.svg)](#architecture)
[![AI: Gemini Flash](https://img.shields.io/badge/AI-Google%20Gemini%20Flash-F4B63F.svg)](#security--serverless-ai)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-12A06B.svg)](#architecture)

---

## 🌟 What SpeakSmart Does

Most language apps trap learners behind menus and multiple-choice grammar quizzes. **SpeakSmart** opens straight into a calm **Daily Speaking Room** so learners practice speaking English regularly with an AI Coach—while getting clear explanations, reply hints, and translations in their own mother tongue.

- **Zero Login Friction:** Everything persists locally in versioned `localStorage` (`SPEAKSMART_V2`).
- **Native Language Bridge:** Switch between **English UI** and **Native UI** anytime—including full **Right-to-Left (RTL)** support for Urdu.
- **Resilient Voice Pipeline:** Uses the Web Speech API (`en-IN` and Indian native language codes) with automatic `MediaRecorder` + Gemini multimodal audio transcription fallback, plus typed input everywhere.

---

## 🌐 Supported Languages

| Language | Native Script | Speech Recognition Code | Layout Direction |
| :--- | :--- | :--- | :--- |
| **Marathi** | मराठी | `mr-IN` | LTR |
| **Hindi** | हिन्दी | `hi-IN` | LTR |
| **Punjabi** | ਪੰਜਾਬੀ | `pa-IN` | LTR |
| **Telugu** | తెలుగు | `te-IN` | LTR |
| **Tamil** | தமிழ் | `ta-IN` | LTR |
| **Bengali** | বাংলা | `bn-IN` | LTR |
| **Urdu** | اردو | `ur-IN` | **RTL (`dir="rtl"`)** |
| **English** | English | `en-IN` | LTR |

---

## ✨ Core Features

### 1. 🎙️ Speak — The Live Speaking Room
- **Real-Time Acoustic Presence:** 60fps microphone volume visualizer (`AudioContext` + `AnalyserNode`) driving concentric rings around the mic stage.
- **Real-Life Indian Scenarios:** *Daily Check-in*, *Work & Office*, *Job Interview*, *Real-Life Calls*, *Tell a Story*, plus smart **Personal Focus** recommendations generated from your past phrasing slips.
- **English Immersion & Bilingual Bridge:** Toggle seamlessly inside the room between English-only conversation and `[Native Language] + English`.
- **Hands-Free & Gentle Modes:** Enable **Hands-Free** to auto-open your mic after the coach finishes speaking, or **Gentle Mode** for slower `0.80x` speech with zero red strike-through marks.
- **Micro-Craft Details:**
  - **Tap-Any-Word** inside AI replies for slow `0.78x` pronunciation, native meaning, and 1-tap saving.
  - **"Need help replying?"** contextual English starters with native hints.
  - **Inline Visual Grammar Diff** + pronunciation tip + auto-saved vocabulary word after each turn.
  - **Session Receipt** summary card on **Finish Call**, plus desktop `Space` shortcut to toggle the mic.

### 2. 🎯 Sound Lab — Pronunciation & Shadowing
- **Indian-Accent Clarity Drills:** *V vs W Contrast*, *TH Sound (`/θ/` and `/ð/`)*, *SH vs S Clarity*, and *Workplace Rhythm* with clickable **Syllable Stress Guides** (`op-er-TOO-ni-tee`, `uh-PREE-shee-ayt`, `WENZ-day`).
- **Echo Dialogues:** 2-line workplace and everyday shadowing practice.
- **Test Your Own Sentence:** Speak or type any real-life English line and see word-by-word diffs plus an **Estimated** clarity score.

### 3. 📖 Wordbook — Flashcards & Phrasing Notebook
- **Audio Flashcards:** Interactive flip deck pairing spoken English pronunciation with native meanings and examples.
- **Vocabulary Vault & Power Words:** Searchable saved words alongside curated high-impact workplace vocabulary.
- **Phrasing Upgrades Notebook:** Ruled-paper log displaying inline diffs of your past spoken sentences vs. polished alternatives.

### 4. 📈 Journey — Weekly Rhythm & Coach Help
- **7-Day Speaking Rhythm:** Visual weekly activity tracker, daily speaking minutes goal, and custom task checklist.
- **Ask a Doubt:** Grammar and phrasing Q&A supporting English, Hinglish, or your native language.
- **Optional Level Calibration & Settings:** 5-question level check (`Beginner`, `Basic`, `Intermediate`), Coach Voice selector + preview, speaking speed control (`0.70x`–`1.20x`), language switching, local API testing key, and full progress reset.

---

## 🏗️ Architecture

```text
speaksmart/
├── index.html                   # PWA-ready SPA shell
├── manifest.json                # Installable web app manifest (192px & 512px PNG icons)
├── sw.js                        # Offline shell & Wordbook service worker
├── dev-server.mjs               # Local Node server with /api/gemini parity
├── netlify.toml                 # Netlify redirects & security headers
├── icons/                       # Generated 192x192 & 512x512 SpeakSmart PNG icons
├── test/
│   └── run-tests.mjs            # Zero-dependency automated test suite (npm test)
├── netlify/functions/gemini.js  # Secure Gemini Flash serverless endpoint
├── css/                         # Design tokens, studio layout, components, RTL
├── js/                          # Modular ESM app, speech, audio meter, micro-UX, views
└── locales/                     # en, hi, mr, pa, te, ta, bn, ur (RTL)
```

---

## 🔒 Security & Serverless AI

- **No Client-Exposed Secrets:** All AI requests route through `/api/gemini` (`netlify/functions/gemini.js`).
- **Environment Configuration:**
  - `GEMINI_API_KEY`: Your Google Gemini API key (held server-side).
  - `GEMINI_MODEL`: Supported Gemini Flash model (defaults to `gemini-2.5-flash`).
  - `ALLOWED_ORIGIN`: Optional CORS origin restriction for production (defaults to `*`).
- **Structured JSON Reliability:** Requests to Gemini enforce `responseMimeType: "application/json"` with a `2048`-token output budget for coaching turns.
- **Honest Error States:** Never swaps in fake canned AI responses when offline or unconfigured—always displays a clear retryable notice.

---

## 💻 Local Development & Testing

1. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   *(Alternatively, you can save a temporary testing key in **Journey → Settings**.)*
2. Start the local Node dev server (serves static files **and** routes `/api/gemini` to the Netlify function):
   ```bash
   npm run dev
   ```
3. Run the automated test suite:
   ```bash
   npm test
   ```
4. Open **http://localhost:3000** in **Google Chrome** or **Microsoft Edge**.

---

## 🚀 Deploying to Netlify

1. Connect this repository in Netlify (**Add new site → Import an existing project**).
2. Add Environment Variables under **Site configuration → Environment variables**:
   - `GEMINI_API_KEY` = your Google Gemini API key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
3. Deploy — `netlify.toml` publishes `.` and maps `/api/gemini` to `/.netlify/functions/gemini`.

---

## 📄 License

Licensed under the [MIT License](./LICENSE).
