# SpeakSmart 🎙️

> **Voice-First AI English Coach & Mock Interview Studio** — Built by **Sanjana Gudwar** to help learners build real-world English fluency directly **English-to-English**, with live conversational coaching, realistic minimal-speech mock interviews, pronunciation clarity drills, and a 5-skill readiness radar.
>
> 🌐 **Live App (Full-Stack Netlify + Live AI):** [https://speaksmart-coach.netlify.app/](https://speaksmart-coach.netlify.app/)  
> 📄 **Academic White Paper (Zenodo DOI):** [10.5281/zenodo.25609116](https://doi.org/10.5281/zenodo.25609116) • [Read WHITEPAPER.md](./WHITEPAPER.md) • [Download PDF](./docs/SpeakSmart-Technical-Whitepaper.pdf)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25609116.svg)](https://doi.org/10.5281/zenodo.25609116)
[![Live App](https://img.shields.io/badge/Live%20Site-Netlify%20Full--Stack-12A06B.svg)](https://speaksmart-coach.netlify.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-0B2545.svg)](./LICENSE)
[![Stack: Vanilla ESM](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20ES%20Modules-0B2545.svg)](#architecture)
[![AI: Gemini Flash](https://img.shields.io/badge/AI-Google%20Gemini%20Flash-F4B63F.svg)](#security--serverless-ai)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-12A06B.svg)](#architecture)

---

## 📖 About SpeakSmart

**SpeakSmart** is a zero-dependency, privacy-first progressive web app (PWA) designed to help students, job seekers, and professionals speak English more naturally and confidently—without mental translation lag.

Instead of passive grammar quizzes, SpeakSmart gives learners a quiet, structured voice studio powered by **Google Gemini Flash** (with hedged multi-model fallback and fast ~1s conversational replies) plus resilient **Web Speech API** + **MediaRecorder** audio capture. All personal profiles, vocabulary decks, streaks, and self-recorded voice replays stay private inside the browser.

**Key Highlights:**
- **English-to-English Immersion:** Trains real speaking flow across everyday conversations, workplace standups, and HR/technical interviews.
- **Minimal-Speaking Mock Interviews:** The AI interviewer speaks ≤ 16 words per turn so *you* do 85%+ of the talking, collecting coaching notes silently until your Session Receipt.
- **Deterministic Voice & Clarity Analytics:** Instant WPM pace feedback, inline LCS visual grammar diffs, blended phonetic clarity scoring, and a 5-axis SVG Skill Readiness Radar.
- **Fast, Private & Installable:** Pure HTML/CSS/ES Modules with offline PWA caching, multi-account local isolation, and zero client-exposed API secrets.
- **Created by:** **Sanjana Gudwar** ([GitHub](https://github.com/sanjanagudwar-design) • Published on [Zenodo](https://doi.org/10.5281/zenodo.25609116))

---

## 🌟 What SpeakSmart Does

**SpeakSmart** removes translation lag by training you directly **English-to-English** across everyday conversations, job interviews, and targeted sound drills.

- **Guided Studio Flow:** **Splash → Welcome (`#/welcome`) → Login / Create Account + Footer (`#/auth`) → Studio Introduction & 6 Divided Workspaces (`#/home`)**, fully responsive across desktop and mobile (`390px+`).
- **Multi-Account Local Profiles (`SPEAKSMART_V2_USER_<id>`):** Create accounts, switch profiles, log out cleanly, or try Guest mode—keeping each learner's streak, vocabulary, phrasing upgrades, and 5-skill radar completely isolated.
- **Resilient Voice Pipeline:** Uses the Web Speech API (`en-IN`) with live `AudioContext` + `AnalyserNode` mic visualization, `MediaRecorder` + Gemini multimodal transcription fallback, and typed fallback everywhere.

---

## ✨ Divided Inside Studio Workspaces

### 1. 🏠 Home Hub & 5-Skill Readiness Radar (`#/home`)
- **Studio Introduction:** Personal greeting, daily streak, spoken minutes tracker, and quick 3-step guide.
- **6 Divided Launch Cards:** Direct access to every focused workspace.
- **5-Skill English Readiness Radar:** Tracks **Fluency & Flow**, **Vocabulary Range**, **Pronunciation Clarity**, **Grammar Accuracy**, and **Speaking Confidence** alongside your **Average WPM Pace** and track completion.

### 2. 🎙️ AI Speaking Coach (`#/speak`)
- **Daily Conversation Tracks:** *Daily Check-in*, *Tell a Story*, *Office Standup*, *Real-Life Calls*, *Interview Intro*, plus smart **Personal Focus** practice from your past phrasing notes.
- **Craft Coaching After Each Turn:** Live recording timer, Words Per Minute (WPM) pace badge, `"Nicely Done"` highlights, inline visual grammar diff, pronunciation tip, saved power word, and **Play My Voice** self-audio replay.
- **Tap-Any-Word & Scaffolds:** Tap any word in an AI reply for slow audio + definition, or open `"Need help replying?"` starters.

### 3. 💼 Live Mock Interview AI (`#/interview`)
- **Minimal-Speaking Interviewer:** Speaks **1 brief question at a time** (16 words max) with **Hands-Free: ON** so you do 85%+ of the talking—just like a real HR panel.
- **5 Role Presets:** *General HR*, *IT / Software*, *BPO / Support*, *Banking & Sales*, and *Teaching*.
- **Post-Call Report:** Silent coaching notes collect strengths and key fixes during the call and appear cleanly in your **Session Receipt** on **Finish Call**.

### 4. 🎯 Sound Lab (`#/sound-lab`)
- **Clarity & Accent Drills:** *V vs W Contrast*, *TH Sound (`/θ/` and `/ð/`)*, *SH vs S Clarity*, and *Professional Workplace Rhythm* with clickable **Syllable Stress Guides** (`WENZ-day`, `op-er-TOO-ni-tee`).
- **Echo Dialogues & Custom Sentence Tester:** Practice realistic 2-line workplace exchanges or speak any custom line—comparing **Play My Voice** against `0.72x` slow and natural playback plus an **Estimated** clarity score.

### 5. 📖 Wordbook & Phrasing Vault (`#/wordbook`)
- **+ Add Your Own Word:** Save custom words, meanings, and example sentences straight into your vault.
- **Live Filtered Vault & CSV Export:** Search words, meanings, or examples cleanly without focus loss.
- **Audio Flashcards & Phrasing Notebook:** Flip cards (`←` / `→` / `Space` / `H`) and review ruled-paper grammar upgrades from past sessions.

### 6. 📈 Journey (`#/journey`)
- **7-Day Speaking Rhythm & Custom Daily Goals**
- **English Doubt Solver:** Clear English-to-English explanations, workplace phrasing examples, and common mistake warnings.
- **5-Question Level Check:** Calibrates `Beginner`, `Basic`, or `Intermediate`.
- **Settings & Backup:** Voice speed (`0.70x`–`1.20x`), preferred coach voice preview, optional local Gemini testing key, JSON export (API key excluded), and progress reset.

---

## 🎨 Brand & Typography

- **Palette:** Navy `#0B2545`, Green `#12A06B`, Amber `#F4B63F`, Studio Background `#F4F8F7`, White Cards, Muted `#4A5D73`.
- **Typography:** Clean humanist geometric pairing—**Outfit** for display headings/wordmark and **DM Sans** for body text & UI controls.

---

## 🏗️ Architecture

```text
speaksmart/
├── index.html                   # PWA-ready SPA shell (Outfit + DM Sans fonts)
├── manifest.json                # Installable web app manifest (192px & 512px PNG icons)
├── sw.js                        # Offline shell & Wordbook service worker
├── dev-server.mjs               # Local Node server with /api/gemini parity
├── netlify.toml                 # Netlify redirects & security headers
├── icons/                       # SpeakSmart 192x192 & 512x512 PNG icons
├── test/
│   └── run-tests.mjs            # Zero-dependency automated test suite (npm test)
├── docs/
│   ├── SpeakSmart-Technical-Whitepaper.html  # Print-ready A4 PDF paper edition
│   └── SpeakSmart-Technical-Whitepaper.pdf   # Publication-ready White Paper PDF
├── WHITEPAPER.md                # IEEE-style Academic Technical White Paper
├── netlify/functions/
│   └── gemini.js                # Secure Gemini Flash + Human Audio TTS serverless endpoint (/api/gemini)
├── css/                         # Design tokens, responsive studio layout, components, RTL
├── js/
│   ├── app.js, auth.js, ai.js   # Studio router, multi-account auth, Gemini gateway
│   ├── config.js, storage.js    # Non-exam scenarios, per-user isolated localStorage
│   ├── micro-ux.js, speech.js   # Visual diff, 5-axis SVG radar, Natural Human Audio & Web Speech
│   └── views/                   # splash, welcome, auth, home, speak-room, interview, sound-lab, wordbook, journey
└── locales/                     # Locale assets
```

---

## 📄 Academic White Paper (Published on Zenodo)

**Title:** *SpeakSmart: A Zero-Dependency, Privacy-First Voice Architecture for English Fluency, Minimalist Mock Interviews, and Pronunciation Analytics*  
**Author:** **Sanjana Gudwar** (`sanjanagudwar@gmail.com`)  
**Published DOI:** [https://doi.org/10.5281/zenodo.25609116](https://doi.org/10.5281/zenodo.25609116)

- **Read Markdown Edition:** [WHITEPAPER.md](./WHITEPAPER.md)
- **Download Official PDF:** [docs/SpeakSmart-Technical-Whitepaper.pdf](./docs/SpeakSmart-Technical-Whitepaper.pdf)
- **Print-Ready A4 HTML:** [docs/SpeakSmart-Technical-Whitepaper.html](./docs/SpeakSmart-Technical-Whitepaper.html)

**Core Contributions Covered in the Paper:**
1. Pure English-to-English studio design removing mental translation latency across 6 dedicated workspaces.
2. Zero-contention single-stream acoustic pipeline with 60fps mic energy metering, `Play My Voice` replay, and automatic `MediaRecorder` multimodal fallback.
3. Minimal-speaking Mock Interview protocol (`≤ 16 words` per interviewer turn) maximizing candidate talk-time with post-call coaching analytics.
4. Deterministic client-side diagnostics: blended phonetic clarity scoring, Longest Common Subsequence (LCS) inline grammar diffs, WPM pace classification, and SHA-256 local profile isolation.

```bibtex
@misc{gudwar2026speaksmart,
  author       = {Gudwar, Sanjana},
  title        = {{SpeakSmart: A Zero-Dependency, Privacy-First Voice Architecture for English Fluency, Minimalist Mock Interviews, and Pronunciation Analytics}},
  month        = dec,
  year         = 2026,
  publisher    = {Zenodo},
  doi          = {10.5281/zenodo.25609116},
  url          = {https://doi.org/10.5281/zenodo.25609116}
}
```

---

## 🔒 Security & Serverless AI

- **No Client-Exposed Secrets:** All AI requests route through `/api/gemini` (`netlify/functions/gemini.js`).
- **Environment Configuration:**
  - `GEMINI_API_KEY`: Your Google Gemini API key (held server-side).
  - `GEMINI_MODEL`: Supported Gemini Flash model (defaults to `gemini-3.5-flash-lite`; TTS uses `gemini-3.8-flash-lite-tts`).
  - `ALLOWED_ORIGIN`: Optional CORS origin restriction for production (defaults to `*`).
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

## 🚀 Live App & Full-Stack Deployment

- **Netlify (Primary Live App with Serverless AI & Human Audio):** [https://speaksmart-coach.netlify.app/](https://speaksmart-coach.netlify.app/) runs the complete frontend + `/api/gemini` serverless proxy (`gemini-3.5-flash-lite` + `gemini-3.8-flash-lite-tts` audio).
- **GitHub Pages (Static UI Mirror):** [https://sanjanagudwar-design.github.io/SpeakSmart/](https://sanjanagudwar-design.github.io/SpeakSmart/) hosts the static PWA shell (requires entering your own Gemini key in **Journey → Settings** or using **Practice Offline**).
- **Deploy Your Own Netlify Instance:**
  1. Connect this repository in Netlify (**Add new site → Import an existing project**).
  2. Add Environment Variables under **Site configuration → Environment variables**:
     - `GEMINI_API_KEY` = your Google Gemini API key
     - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
  3. Deploy — `netlify.toml` publishes `.` and maps `/api/gemini` to `/.netlify/functions/gemini`.

---

## 📄 License

Licensed under the [MIT License](./LICENSE).
