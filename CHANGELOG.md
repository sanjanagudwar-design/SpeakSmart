# SpeakSmart — Changelog & Milestone Updates

## [2.2.1] - 2026-12-27
### Documentation, White Paper & Repository Polish
- **About SpeakSmart & README Refresh**: Added a dedicated **About SpeakSmart** section, refined top-level description, creator attribution (**Sanjana Gudwar**), and updated the GitHub repository metadata & homepage link.
- **Updated Academic White Paper DOI**: Synced Zenodo DOI badges, links, and BibTeX citation in `README.md` to **`10.5281/zenodo.25609116`** matching `SpeakSmart_White_Paper.pdf`.
- **Contributor Guide**: Added `CONTRIBUTING.md` with local development, testing (`npm test`), and pull request guidelines.

## [2.3.0] - 2026-12-14
### Portfolio & Resume Live Demo Mode (`?demo=1`)
- **Zero-Friction Live Demo Entry (`?demo=1`)**: Added instant **Interactive Portfolio Demo** support (`https://sanjanagudwar-design.github.io/SpeakSmart/?demo=1`) plus **Live Demo** buttons on both Welcome (`#/welcome`) and Auth (`#/auth`) screens so reviewers and recruiters can explore SpeakSmart with zero sign-up or API key setup.
- **Isolated Seeded Demo Profile (`SPEAKSMART_DEMO_V2`)**: Loads realistic streak, spoken minutes, 5-skill radar mastery scores, Wordbook cards, Phrasing Upgrades, and completed tracks without modifying any regular learner's `localStorage` data, with a clean **`Exit Demo`** banner.
- **Explicitly Labeled Demo Coaching Previews**: When `/api/gemini` has no key configured inside active demo mode, coaching turns, minimal mock interviews, pronunciation tips, and Doubt Solver return realistic, clearly labeled **Demo Preview** responses (`isDemoSimulated: true`), while normal mode keeps strict error reporting untouched.

## [2.2.0] - 2026-12-14
### English-to-English Studio, Landing Overview, Footer & Divided Features
- **Academic Technical White Paper (`WHITEPAPER.md` & `docs/SpeakSmart-Technical-Whitepaper.html`)**: Authored an IEEE-style academic technical paper under **Sanjana Gudwar** with abstract, architecture diagrams, mathematical specifications, verification metrics, and one-click print-to-PDF support.
- **Pure English-to-English Experience**: Switched all AI prompts, explanations, pronunciation tips, doubt solver guidance, and word definitions to clear plain English without multi-language UI friction.
- **Refreshed Studio Typography (`Outfit` + `DM Sans`)**: Replaced heavy serif headings across cards, navigation, and landing copy with clean humanist geometric typography (`Outfit` display headings + `DM Sans` body text).
- **Guided Flow (`Welcome -> Login/Sign Up + Footer -> Studio Intro & Divided Features`)**: Added a focused welcoming screen (`#/welcome`), full enhanced footer directly on `#/auth` (`#/login`, `#/signup`), and post-login Studio Introduction + How-It-Works + Divided Features + Readiness Radar inside `#/home` across mobile and desktop viewports.
- **QA Reliability & Wordbook Fixes**: Preserved router `routeParams` across hash updates (fixing deep links like `Setup Key` -> `Settings`, `Doubt Solver`, `Level Check`, and Interview Tracks), added a `+ Add Your Own Word` custom form & flicker-free search to Wordbook, and bumped PWA service worker cache (`speaksmart-v2-shell-3`).
- **Divided Inside App Architecture**: Organized signed-in workspaces cleanly into **Home (`#/home` — Hub + 5-Skill Readiness Radar)**, **Speak AI (`#/speak`)**, **Mock Interview (`#/interview` — dedicated minimal-speaking Live Interview AI)**, **Sound Lab (`#/sound-lab`)**, **Wordbook (`#/wordbook`)**, and **Journey (`#/journey`)**.

## [2.1.0] - 2026-12-14
### Account Profiles, All-8-Languages Header Switcher & Readiness Analytics
- **Login & Create New Account (`#/auth`)**: Added full account creation (`Full Name`, `Email`, `Password`, and helper language picker), `Log In`, saved local account quick-fill, `Sign In` / avatar account dropdown in the top header, `Switch Account`, `Log Out`, and per-user isolated `localStorage` profiles (`js/auth.js`, `js/storage.js`).
- **Live Interview AI (`#/speak` Minimal Mode)**: Added `Live Interview AI` mode with role presets (`General HR`, `IT / Software`, `BPO / Support`, `Banking & Sales`, `Teaching`), ultra-brief 1-sentence AI follow-up questions (`ai.coachMinimalTurn`), automatic hands-free listening, and silent coaching collection revealed in the **End-of-Call Report**.
- **All-8-Languages Header Dropdown (`#topbar-lang-btn`)**: Replaced the single-toggle header pill with a global language popover exposing all 8 languages (`Marathi`, `Hindi`, `Punjabi`, `Telugu`, `Tamil`, `Bengali`, `Urdu`, and `English Only`) plus a live `Menus UI: English / Native` toggle on every screen.
- **5-Skill English Readiness Radar (`#/journey`)**: Added interactive 5-axis SVG Skill Radar Chart (`Fluency`, `Vocabulary`, `Confidence`, `Clarity`, `Grammar`), per-skill mastery bars, overall profile badge, average speaking pace (WPM), and guided track completion count — strictly focused on daily communication and job interviews rather than exams.
- **6 Non-Exam Guided Tracks (`#/speak`)**: Organized practice into **Daily English** (`Daily Check-in`, `Tell a Story`), **Job Interviews** (`Interview Intro`, `Tough HR Questions`), and **Workplace & Calls** (`Office Standup`, `Real-Life Calls`) with completion checkmarks.
- **Speaking Pace (WPM), Recording Timer & Self-Audio Replay**: Added live blinking recording timer pills (`#rec-timer-pill` in Speaking Room, `#lab-rec-timer-pill` in Sound Lab), automatic **Words Per Minute (WPM)** pace diagnostics (`Calm & Careful`, `Natural Pace`, `Quick Pace`), **Play My Voice** side-by-side self-recording replay in both Speaking Room and Sound Lab, and **"Nicely Done"** positive reinforcement highlights in AI Coach feedback.

## [2.0.0] - 2026-12-08
### Reimagined & Polished
- **Daily Speaking Room (Hero Experience)**: Replaced multi-box dashboard with a calm, voice-first speaking stage featuring `English Immersion` and `[Native] + English` bilingual bridge modes, 5 daily scenarios, and smart `Personal Focus` drills.
- **Living Acoustic Presence & Resilient Mic**: Added 60fps Web Audio (`AudioContext` + `AnalyserNode`) microphone physics, fresh per-turn `SpeechRecognition` lifecycle with trailing interim recovery, and automatic `MediaRecorder` + Gemini multimodal audio transcription fallback.
- **Small Craft Details**: Added **Tap-Any-Word** slow audio & native-meaning popover, **Inline Visual Grammar Diffs**, **Need help replying?** contextual scaffolds, **Hands-Free** auto-turn loop, **Gentle Mode**, and a **Session Receipt** wrap-up ritual.
- **Sound Lab**: Added clickable **Syllable Stress Guides**, **Echo Dialogues** shadowing drills, and **Test Your Own Sentence** custom tester.
- **Wordbook & Journey**: Added interactive **Audio Flashcards**, ruled-paper **Phrasing Upgrades Notebook**, 7-day **Speaking Rhythm** tracker, **Ask a Doubt** helper, optional Level Check, and full Reset option.
- **PWA & Local Parity**: Added `manifest.json`, offline shell `sw.js`, `dev-server.mjs` with `/api/gemini` parity, `GET /api/gemini` health check, and full desktop/mobile QA fixes.

## [1.0.0] - 2026-12-01
### Added
- **Native Language Bridge Engine**: Full reactive i18n support across 8 languages (Marathi, Hindi, Punjabi, Telugu, Tamil, Bengali, Urdu, and English) with Urdu RTL layout.
- **Serverless Gemini Integration**: Secure Netlify Function endpoint (`netlify/functions/gemini.js`).
