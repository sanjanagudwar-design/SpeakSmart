# SpeakSmart 🎙️
> **Your AI English coach** — A voice-first English speaking mentor tailored for Indian learners.

[![Netlify Status](https://api.netlify.com/api/v1/badges/your-badge/deploy-status)](https://app.netlify.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

---

## 🌟 Overview
**SpeakSmart** is an intelligent, voice-first speaking coach built specifically for Indian learners. The core breakthrough is the **Native Language Bridge**: the learner selects their native language (Marathi, Hindi, Punjabi, Telugu, Tamil, Bengali, Urdu, and extensible), and the entire user interface and explanations appear in that language, while conversation and speaking practice happen in English.

---

## 🎨 Design System & Logo
- **Bridge Logo**: SVG bridge icon linking native language roots to fluent spoken English.
- **Wordmark**: "**Speak**" in Navy (`#0B2545`) and "**Smart**" in Green (`#12A06B`), bold serif typography with tagline below in muted sans (`#4A5D73`).
- **Color Palette**:
  - **Navy** (`#0B2545`): Headers, hero sections, primary text
  - **Green** (`#12A06B`): Primary CTA buttons, progress, positive feedback
  - **Amber** (`#F4B63F`): Highlights, daily streaks, rewards, tips
  - **Background** (`#F4F8F7`): Clean, eye-friendly canvas
  - **Cards** (`#FFFFFF`): 12–16px rounded corners with subtle elevation shadows
- **Typography**: Bold serif (`Playfair Display`, `Georgia`) for headings, clean sans (`Inter`, system-ui) for body (16px minimum, 44px tap targets).
- **Layout**: Mobile-first with bottom navigation on phones, responsive sticky sidebar on desktop. Full RTL support for Urdu (`dir="rtl"` with logical CSS properties).

---

## 🚀 Key Features

### 1. 🎙️ AI Coach (English Only) — Hero Feature
Natural 1-on-1 spoken conversation with real-time audio interaction via the Web Speech API (`SpeechRecognition` in `en-IN` and `speechSynthesis`).
- **Structured Feedback Format (after every turn):**
  - 🎯 **One Correction:** Specific grammar or vocabulary fix explained in the learner's native language.
  - 🗣️ **One Pronunciation Tip:** Tongue and mouth positioning advice tailored for Indian speakers.
  - ✨ **One Better Sentence:** A more natural, polished way to phrase the thought.
  - 📚 **One New Word Saved:** Automatically saved to your personal Vocabulary Vault with meaning, native translation, and example sentence.

### 2. 🗣️ AI Coach (Bilingual Support)
For learners who hesitate or lack words in English:
- Speak or type in your native language (Hindi, Marathi, etc.) or mixed Hinglish.
- The AI responds in English, shows the precise English translation with a speaker button, and explains key concepts in your native tongue.

### 3. 💼 Job Interview Practice
Simulate real workplace interviews for 6 key Indian job sectors:
- **IT & Software**
- **BPO & Customer Support**
- **Banking & Financial Services**
- **Sales & Business Development**
- **Teaching & Education**
- **General HR & Behavioral**
Includes real-time HR tips after every answer and an end-of-session **Performance Report** with readiness score, demonstrated strengths, and recommended improvements.

### 4. 🎯 Pronunciation Corrector
- Focus on tricky Indian English phonetic contrasts (/v/ vs /w/, /θ/ and /ð/ 'th' sound, /ʃ/ vs /s/).
- Immediate **Estimated Accuracy Score** calculated from phonetic Levenshtein comparison + AI analysis.
- Visual word-by-word diffing (green for accurate, red for words needing practice).

### 5. 💡 Doubt Solver
- Ask any grammar, translation, or sentence phrasing question in English, your native language, or Hinglish.
- Instant clear answers with realistic everyday examples, common mistakes to avoid, and pro memory tips.

### 6. 📊 Tracker & Daily Tasks
- Automatic **Daily Streak** calculation.
- Spoken minutes tracker and vocabulary vault count.
- Daily speaking challenges + ability to add custom tasks.
- Personal Vocabulary Vault and Mistake Log.

---

## 🏗️ Architecture

```
speaksmart/
├── index.html                   # Responsive SPA entry point
├── netlify.toml                 # Serverless redirect & security headers
├── netlify/
│   └── functions/
│       └── gemini.js            # Secure Netlify Function for Google Gemini API
├── css/
│   ├── variables.css            # Palette, typography, spacing, radii
│   ├── base.css                 # CSS reset, font imports, accessibility
│   ├── layout.css               # Mobile bottom nav & desktop sidebar
│   ├── components.css           # Buttons, cards, badges, mic pulse, audio waveforms
│   ├── features.css             # Feature views styling
│   └── rtl.css                  # Urdu RTL support with logical properties
├── js/
│   ├── config.js                # Global brand config (name, tagline, languages)
│   ├── storage.js               # Unified localStorage manager (SPEAKSMART_V1)
│   ├── i18n.js                  # Internationalization engine
│   ├── speech.js                # Web Speech API & voice synthesis wrapper
│   ├── ai.js                    # Gemini API client & structured prompts
│   ├── pronunciation.js         # Phonetic & Levenshtein scoring analyzer
│   ├── app.js                   # Client-side router & orchestrator
│   └── views/
│       ├── splash.js            # Splash screen with logo
│       ├── intro.js             # Welcome & platform introduction
│       ├── lang-picker.js       # Native language selector
│       ├── level-test.js        # 5-question English diagnostic test
│       ├── home.js              # Main dashboard
│       ├── coach-english.js     # Hero 1-on-1 English voice coach
│       ├── coach-bilingual.js   # Bilingual coach with translation
│       ├── interview.js         # Sector-specific mock interview & report
│       ├── pronunciation-view.js# Pronunciation practice & scoring
│       ├── doubt-solver.js      # Grammar & Hinglish doubt assistant
│       ├── tracker.js           # Progress stats, tasks, & vocab vault
│       └── profile.js           # Settings, language change, local API key
└── locales/
    ├── en.json                  # English
    ├── hi.json                  # Hindi (हिन्दी)
    ├── mr.json                  # Marathi (मराठी)
    ├── pa.json                  # Punjabi (ਪੰਜਾਬੀ)
    ├── te.json                  # Telugu (తెలుగు)
    ├── ta.json                  # Tamil (தமிழ்)
    ├── bn.json                  # Bengali (বাংলা)
    └── ur.json                  # Urdu (اردو, RTL)
```

---

## 🔒 Security & Serverless AI
- **No Client API Keys**: The client never exposes Gemini API keys.
- **Netlify Function**: All AI requests are routed through `/.netlify/functions/gemini`.
- **Environment Variables**:
  - `GEMINI_API_KEY`: Your Google Gemini API key.
  - `GEMINI_MODEL`: Supported Gemini model (defaults to `gemini-2.5-flash`).

---

## 💻 Local Development

### Option A: Using Netlify CLI (Recommended for full serverless testing)
```bash
# Install Netlify CLI globally if needed
npm install -g netlify-cli

# Start Netlify dev environment (serves static files and functions)
netlify dev
```

### Option B: Using any static server
```bash
# Start a simple local server
npx serve .
# Or Python
python -m http.server 8000
```
*(When using Option B, you can enter an optional Gemini API key under **Profile > Developer Settings** for direct client testing!)*

---

## 🚀 Deploying to Netlify
1. Push this repository to GitHub.
2. In Netlify, click **"Add new site" > "Import an existing project"** and select your `SpeakSmart` repository.
3. In **Site Configuration > Environment Variables**, add:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
4. Click **Deploy site**.

---

## 📄 License
MIT License. Crafted for Indian learners.
