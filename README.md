# SpeakSmart 🎙️
> **Your AI English coach** — Build fluent English, crisp pronunciation, and rich vocabulary through daily voice conversations bridged from your native language.

---

## 🌟 Concept & Vision
**SpeakSmart** is a voice-first AI English coach built for Indian learners. Instead of overwhelming menus or textbook quizzes, SpeakSmart opens directly into a calm **Daily Speaking Room** where you talk regularly with an AI Coach in English while receiving gentle guidance, translations, and pronunciation tips in your own mother tongue (**Marathi, Hindi, Punjabi, Telugu, Tamil, Bengali, Urdu**, with full Urdu RTL support and a 1-click English UI toggle).

---

## ✨ Key Capabilities

### 1. 🎙️ Speak — The Live Speaking Room (Hero Experience)
- **Living Voice Presence:** Concentric voice stage driven by 60fps Web Audio (`AudioContext` + `AnalyserNode`) microphone volume physics.
- **Regular Daily Scenarios:** *Daily Check-in*, *Work & Office*, *Job Interview*, *Real-Life Calls*, *Tell a Story*, plus smart **Personal Focus** recommendations.
- **English Immersion & Bilingual Bridge:** Switch seamlessly inside the room between English-only conversation and `[Native Language] + English` bilingual mode.
- **Hands-Free Call & Gentle Mode:** Optional auto-listen loop after each AI reply (`Hands-Free`), plus `Gentle Mode` (slower voice and zero red error marks for shy beginners).
- **Small Craft Details:**
  - **Tap-Any-Word** in AI captions for slow `0.78x` pronunciation, native meaning, and 1-tap save.
  - **"Need help replying?"** contextual English reply starters with native hints.
  - **Inline Visual Grammar Diff** + pronunciation tip + auto-saved vocabulary word after every turn.
  - **Session Receipt** wrap-up ritual on **Finish Call**.

### 2. 🎯 Sound Lab (Pronunciation & Shadowing)
- Focused Indian-English drills (*V vs W*, *TH sounds*, *SH vs S*, *Workplace Rhythm*) with clickable **Syllable Stress Guides** (`op-er-TOO-ni-tee`, `WENZ-day`).
- **Echo Dialogues:** 2-line workplace and daily shadowing practice.
- **Test Your Own Sentence:** Practice any real-life English sentence and receive an **Estimated** clarity score and word-by-word feedback.

### 3. 📖 Wordbook (Flashcards & Phrasing Notebook)
- Interactive **Audio Flashcards** (tap to flip between spoken word and native meaning/example).
- Searchable **Vocabulary Vault** + curated **Power Words**.
- Ruled-paper **Phrasing Upgrades Notebook** displaying inline diffs of your past spoken improvements.

### 4. 📈 Journey (Weekly Rhythm & Quick Help)
- 7-day **Speaking Rhythm** dots, daily speaking goals, and custom checklist items.
- **Ask a Doubt:** Quick grammar & phrasing helper in English, Hinglish, or your native language.
- Optional 5-question **Level Calibration Check** and language/voice/API settings.

---

## 🏗️ Architecture

```
speaksmart/
├── index.html                   # PWA-ready SPA entry point
├── manifest.json                # Installable app manifest
├── sw.js                        # Offline shell & Wordbook service worker
├── dev-server.mjs               # Local Node server with /api/gemini parity
├── netlify.toml                 # Netlify redirects & security headers
├── netlify/functions/gemini.js  # Secure Gemini Flash serverless endpoint
├── css/                         # Design tokens, studio layout, components, RTL
├── js/
│   ├── app.js                   # Top Studio Bar + Mobile Bottom Nav router
│   ├── config.js                # Brand identity, languages, scenarios, power words
│   ├── storage.js               # Versioned localStorage + weak-spot analyzer
│   ├── i18n.js                  # Reactive native/English UI & RTL engine
│   ├── speech.js                # Web Speech API + MediaRecorder fallback
│   ├── audio-meter.js           # Real-time Web Audio microphone analyzer
│   ├── micro-ux.js              # LCS inline diff, word popover, Session Receipt
│   ├── ai.js                    # Gemini client + multimodal audio transcription
│   ├── pronunciation.js         # Phonetic scoring, stress guides & echo lines
│   └── views/
│       ├── splash.js            # Brand splash
│       ├── welcome.js           # Unified mother-tongue bridge onboarding
│       ├── speak-room.js        # Hero Live Speaking Room
│       ├── sound-lab.js         # Pronunciation drills, Echo, Custom Tester
│       ├── wordbook.js          # Audio flashcards, Vault, Upgrades notebook
│       └── journey.js           # Weekly rhythm, Doubt helper, Level & Settings
└── locales/                     # en, hi, mr, pa, te, ta, bn, ur (RTL)
```

---

## 💻 Local Development

1. Copy `.env.example` to `.env` and add your Gemini API key (`GEMINI_API_KEY=...`), or enter a temporary testing key under **Journey → Settings**.
2. Start the local dev server (serves static files + `/api/gemini` Netlify function):
   ```bash
   npm run dev
   ```
3. Open **http://localhost:3000** in Google Chrome or Microsoft Edge.

---

## 🚀 Deploying to Netlify
1. Import the repository in Netlify.
2. Set **Environment Variables**:
   - `GEMINI_API_KEY` = your Google Gemini API key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
3. Deploy!
