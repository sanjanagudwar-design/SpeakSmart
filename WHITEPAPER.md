# SpeakSmart: A Zero-Dependency, Privacy-First Voice Architecture for English Fluency, Minimalist Mock Interviews, and Pronunciation Analytics

**Author:** Sanjana Gudwar (`sanjanagudwar@gmail.com`)  
**Affiliation:** Independent Software Engineering & Educational Technology Research  
**Version / Date:** v2.2 Technical White Paper — December 2026  
**Source Repository:** https://github.com/sanjanagudwar-design/SpeakSmart  
**Live Deployment:** https://sanjanagudwar-design.github.io/SpeakSmart/  
**Zenodo Record & DOI:** [https://doi.org/10.5281/zenodo.25195138](https://doi.org/10.5281/zenodo.25195138) (`v1`, Concept DOI: `10.5281/zenodo.25195137`)  
**License & Copyright:** Copyright © 2026 Sanjana Gudwar. All rights reserved on paper text; source code licensed under the [MIT License](./LICENSE).

---

## Abstract

Second-language English learners frequently experience *speaking anxiety* and *mental translation latency* when practicing through traditional text-based grammar quizzes or verbose chatbot tutors. In simulated job interviews, overly chatty conversational AI agents further reduce candidate talking time and break realism by interrupting answers with immediate inline corrections. This paper presents **SpeakSmart**, a zero-dependency, browser-native Progressive Web Application (PWA) built using modular ECMAScript (`ES Modules`), Web Speech & Web Audio APIs, and a thin serverless Google Gemini (`gemini-2.5-flash`) proxy. SpeakSmart introduces: (1) a **pure English-to-English studio architecture** segmented into dedicated learning workspaces; (2) a **zero-contention single-stream acoustic pipeline** combining live 60fps microphone energy feedback with local self-audio replay (`Play My Voice`) and automatic `MediaRecorder` multimodal fallback; (3) a **minimal-speaking Mock Interview protocol** limiting AI turns to a single focused sentence (`≤ 16 words`) while silently logging coaching analytics for post-call review; and (4) deterministic client-side diagnostics including **blended phonetic clarity scoring**, **Longest Common Subsequence (LCS) inline grammar diffs**, **Words-Per-Minute (WPM) pace classification**, and **isolated SHA-256 client-side user profiles**. Automated unit verification (`11/11` passing assertions) and headless cross-viewport browser evaluations (`1280×800` desktop and `390×844` mobile) confirm functional reliability and responsive integrity without heavy frontend frameworks.

**Index Terms:** *Computer-Assisted Language Learning (CALL), Conversational AI, Mock Interview Simulation, Web Speech API, Pronunciation Scoring, Progressive Web Apps, Privacy-First Architecture.*

---

## I. Introduction

Fluency in spoken English and interview communication remains a critical barrier for students and early-career professionals worldwide. Conventional language-learning platforms typically suffer from three structural limitations:

1. **Translation Cognitive Overhead:** Displaying bilingual translations and grammar explanations on every interaction encourages word-by-word mental translation rather than direct English thought formulation.
2. **Low Learner Talk-Time Ratio:** Standard conversational chatbots produce multi-paragraph responses and immediate corrective lectures after every turn, reducing the learner's active speaking proportion and disrupting realistic interview pacing.
3. **Opaque Metrics & Privacy Friction:** Heavy third-party frameworks, mandatory cloud databases for personal practice audio, and unexplained pronunciation percentages hinder responsiveness, offline access, and learner trust.

To address these challenges, **SpeakSmart** was engineered from first principles around four design objectives:

- **Direct English-to-English Immersion:** All coaching feedback, plain-English word definitions, phrasing upgrades, and doubt explanations remain cleanly in accessible English.
- **Divided Studio Architecture:** Distinct cognitive tasks are cleanly separated after authentication into dedicated workspaces (`Home Hub`, `Speak AI`, `Mock Interview`, `Sound Lab`, `Wordbook`, and `Journey`).
- **Voice-First Zero-Contention Audio:** Live microphone visualization, speech recognition, and user voice replay operate without competing `getUserMedia()` hardware locks.
- **Honest Client-Server Separation:** Static assets run natively as a standalone PWA, while LLM reasoning passes cleanly through a stateless serverless proxy (`netlify/functions/gemini.js`) without exposing API credentials to the browser.

---

## II. Guided User Flow & Workspace Segmentation

Rather than overloading users on a single screen, SpeakSmart implements a staged state-machine navigation model (`js/app.js`) across desktop (`≥ 960px` top navigation bar) and mobile (`390px+` bottom tab bar):

1. **Splash (`#/splash`):** Brand initialization and route check (`auth.getCurrentUser()` / `profile.hasOnboarded`).
2. **Welcoming Gate (`#/welcome`):** Concise brand introduction paired with an audio coach preview (`SpeechSynthesis`) and direct routing into authentication.
3. **Authentication & Account Footer (`#/auth`, `#/login`, `#/signup`):** Supports full account registration, sign-in, quick-fill local profiles, guest access, and a 5-column studio footer containing direct workspace deep links and privacy disclosures.
4. **Post-Login Home Hub (`#/home`):** Presents the *SpeakSmart Studio Introduction*, a 3-step usage guide, 6 cleanly divided launch cards, and the **5-Skill English Readiness Radar**.

```mermaid
flowchart LR
    S["Splash (#/splash)"] --> W["Welcome (#/welcome)"]
    W --> A["Login / Sign Up + Footer (#/auth)"]
    A --> H["Home Hub & Readiness Radar (#/home)"]
    H --> SP["Speak AI (#/speak)"]
    H --> IV["Mock Interview AI (#/interview)"]
    H --> SL["Sound Lab (#/sound-lab)"]
    H --> WB["Wordbook & Flashcards (#/wordbook)"]
    H --> JN["Journey: Doubts, Level & Habits (#/journey)"]
```

---

## III. System Architecture & Serverless Design

SpeakSmart eliminates build toolchains, bundlers, and runtime frameworks—comprising 47 modular files across plain HTML5, CSS3 custom tokens, ES Modules, and a Netlify serverless endpoint (`netlify.toml` routing `/api/gemini` to `/.netlify/functions/gemini`).

### A. Stateless Gemini Serverless Proxy (`netlify/functions/gemini.js`)

Client calls route through `AiService.callGemini()` (`js/ai.js`) to the Node serverless handler:

- **Methods Supported:** `OPTIONS` (`204` CORS preflight), `GET` (health check returning `{ ok, hasServerKey, model }`), and `POST` (generation endpoint).
- **Model Configuration:** Uses `process.env.GEMINI_MODEL` defaulting to `gemini-2.5-flash` with `responseMimeType: "application/json"`, `temperature: 0.7` (`0.55` for minimal interviews, `0.3` for lexical lookups, `0.1` for transcription), and `maxOutputTokens: 2048`.
- **Fail-Loud Integrity:** Missing server keys return `HTTP 401 MISSING_API_KEY`; client UI displays honest retryable error banners rather than synthesizing canned mock responses.

### B. Client-Side Multi-Account Isolation (`js/auth.js` & `js/storage.js`)

User profiles and credentials reside locally without external PII transmission:

- **Password Hashing:** Passwords are salted with the unique account ID (`u_<timestamp>_<rand>`) and hashed via Web Crypto `SHA-256` (`crypto.subtle.digest`) with a deterministic 64-bit mixing fallback for non-secure execution contexts.
- **Namespace Scoping:** Account metadata is stored under `SPEAKSMART_ACCOUNTS_V1`, while each authenticated user's learning state (streak, minutes spoken, WPM history, 5-skill vector, tasks, vocabulary vault, phrasing upgrades, and settings) is isolated under `SPEAKSMART_V2_USER_<id>`. Exported JSON backups explicitly strip `settings.localApiKey`.

---

## IV. Core Algorithms & Conversational Protocols

### A. Zero-Contention Audio Capture & Self-Replay (`js/speech.js`, `js/audio-meter.js`)

Calling `navigator.mediaDevices.getUserMedia()` concurrently with Web `SpeechRecognition.start()` triggers hardware lock conflicts on Windows and Android Chromium environments. SpeakSmart resolves this through two design rules:

1. **Deferred Acoustic Metering:** In Web Speech mode, `SpeechEngine` instantiates a fresh `SpeechRecognition` object per turn (`lang = 'en-IN'`, `interimResults = true`) and buffers trailing interim tokens so manual stops never discard spoken phrases. `MicEnergyMeter` attaches `AudioContext` + `AnalyserNode` (`fftSize = 256`) inside `onStart` (`150ms` offset) and shares a single `MediaRecorder` stream when owned.
2. **Automatic Recorder Fallback:** When `SpeechRecognition` is absent or throws browser `network` / `service-not-allowed` blocks, `SpeechEngine` transparently transitions to `MediaRecorder` capture (`onRecordedAudio`) and forwards the encoded audio blob to Gemini multimodal transcription (`transcribeAudio`). Both paths surface a local `URL.createObjectURL(blob)` replay button (**Play My Voice**) alongside synthesized coach audio.

### B. Minimalist Live Mock Interview Protocol (`js/ai.js`, `js/views/interview.js`)

Standard AI tutors dominate conversation turn lengths. In `#/interview` (`coachMinimalTurn`), SpeakSmart alters prompt engineering and UI state to maximize learner talk time (`≥ 85%`):

- **Strict Turn Budget:** The system prompt enforces a hard ceiling of **1 short sentence (`≤ 16 words`)** per AI turn—consisting of an optional 1–3 word neutral acknowledgment plus one targeted follow-up question tailored to five selectable interviewer roles (*General HR*, *IT / Software*, *BPO / Support*, *Banking & Sales*, *Teaching*).
- **Automated Turn-Taking:** Selecting Mock Interview enables `Hands-Free: ON`, automatically reopening microphone capture `480ms` after `speechSynthesis` completes (`onEnd`).
- **Silent Deferred Evaluation:** During the call, large grammar cards are suppressed to prevent reading distraction. Positive strengths (`nicelyDone`) and corrective fixes (`correction`) continue streaming silently in structured JSON and render as **What Went Well** and **Key Interview Fixes** inside the post-call **Session Receipt**.

### C. Blended Phonetic Clarity Estimation (`js/pronunciation.js`)

In **Sound Lab** (`#/sound-lab`), `PronunciationAnalyzer.evaluate(target, transcript)` avoids opaque black-box scoring by explicitly computing an **estimated** word-plus-character alignment score labeled transparently as an estimate:

1. Input strings are normalized via $C(s) = \text{trim}(\text{collapseSpaces}(\text{stripPunctuation}(\text{lowercase}(s))))$.
2. Each target word $w_i$ is marked `correct` if an uttered word $u_j$ matches exactly or within edit distance $\text{Lev}(u_j, w_i) \le 1$, yielding word match ratio $S_{\text{word}} = \frac{m}{|W|}$.
3. Full-phrase character similarity uses normalized Levenshtein distance:

$$S_{\text{char}} = \max\left(0, \frac{\max(|T|, |U|) - \text{Lev}(T, U)}{\max(|T|, |U|)}\right)$$

4. The final clarity estimate blends lexical recall and phonetic precision ($0$ for empty transcripts; otherwise bounded to $[10, 98]$):

$$\text{Score} = \text{clamp}\Big(\text{round}\big((0.60 \cdot S_{\text{word}} + 0.40 \cdot S_{\text{char}}) \times 100\big),\; 10,\; 98\Big)$$

### D. Word-Level LCS Grammar Diff (`js/micro-ux.js`)

After speaking coach turns, `renderInlineDiff(original, better)` constructs a $(m+1) \times (n+1)$ Longest Common Subsequence dynamic programming matrix across normalized word tokens, backtracing shared anchors (`.diff-same`), omitted filler/errors (`.diff-removed`, hidden in *Gentle Mode*), and natural replacements (`.diff-added`).

### E. Speaking Pace (WPM) & 5-Skill Readiness Model (`js/micro-ux.js`, `js/storage.js`)

Turn duration $d$ (seconds) and spoken word count $w$ feed `computeWpmStats`:

$$\text{WPM} = \text{round}\left(\frac{w}{d} \times 60\right), \quad \text{valid for } w \ge 3,\; d \ge 1.2\text{s},\; 25 \le \text{WPM} \le 240$$

Pace is classified into **Calm & Careful** (`< 85 WPM`), **Natural Pace** (`85–155 WPM`), or **Quick Pace** (`> 155 WPM`). `storage.recordTurnMetrics()` updates rolling averages alongside five tracked competencies rendered in SVG (`renderSkillRadarSvg`): **Fluency**, **Vocabulary**, **Clarity**, **Grammar**, and **Confidence**.

---

## V. Verification & Quality Assurance

All automated and browser-level checks were executed against the repository codebase:

| Verification Layer | Scope Covered | Observed Result |
| :--- | :--- | :--- |
| **Unit & API Suite (`npm test`)** | Serverless `gemini.js` (`OPTIONS`, `GET`, `POST`, `405`, `401`, `400`), `PronunciationAnalyzer`, locale JSON validity, `APP_CONFIG`, `sw.js` `SHELL_ASSETS` integrity, WPM & SVG Radar, isolated multi-user `auth.js` (`Create`, `Login`, `Logout`), and mocked `coachMinimalTurn` constraint check | **11 / 11 tests passing** |
| **Desktop E2E Browser (`1280×800`)** | Full flow across `#/welcome` → `#/auth` (+ validation alerts & footer drawer) → `#/home` → `#/speak` → `#/interview` → `#/sound-lab` → `#/wordbook` (custom save + live search) → `#/journey` (5/5 quiz, tasks, JSON export) | **0 uncaught JS errors**, `0px` horizontal overflow, `66.93px` topbar clearance |
| **Mobile E2E Browser (`390×844`)** | Responsive checks across all routes, 6-tab bottom navbar, stacked 5-column footer clearance, and scrollable pill tracks | **0 uncaught JS errors**, `0px` horizontal overflow, `37.83px` footer clearance above mobile nav |
| **Live Production Deployment** | Static GitHub Pages verification (`https://sanjanagudwar-design.github.io/SpeakSmart/`) | **`status = built`**, **HTTP `200`** verified on root, `manifest.json`, and `js/app.js` |

---

## VI. Limitations & Future Work

1. **Estimated Phonetics vs. Forced Acoustic Alignment:** Because browser `SpeechRecognition` returns discrete text tokens rather than phoneme-level posterior probabilities, `PronunciationAnalyzer` estimates clarity at the text/character edit level rather than acoustic formant/VOT measurement. Integrating WebAssembly forced-alignment (e.g., Sherpa-ONNX / Whisper tiny phoneme models) is a clear future direction.
2. **Live AI Dependency on Serverless Runtime:** Static hosts such as GitHub Pages serve all UI modules and local diagnostics (`Wordbook`, `Sound Lab` local scoring, `Level Check`, `Habit Tracker`), while generative AI turns require deploying `netlify/functions/gemini.js` to Netlify or an equivalent Node serverless runtime with `GEMINI_API_KEY`.
3. **Controlled Pedagogical Efficacy Study:** Longitudinal classroom studies measuring pre/post WPM growth, filler reduction, and interviewer rubric scores across 4–8 weeks of daily SpeakSmart usage represent planned academic follow-up work.

---

## VII. Citation

```bibtex
@misc{gudwar2026speaksmart,
  author       = {Sanjana Gudwar},
  title        = {SpeakSmart: A Zero-Dependency, Privacy-First Voice Architecture for English Fluency, Minimalist Mock Interviews, and Pronunciation Analytics},
  year         = {2026},
  publisher    = {Zenodo},
  version      = {v1},
  doi          = {10.5281/zenodo.25195138},
  url          = {https://doi.org/10.5281/zenodo.25195138},
  note         = {Source: https://github.com/sanjanagudwar-design/SpeakSmart | Live: https://sanjanagudwar-design.github.io/SpeakSmart/}
}
```
