# SpeakSmart — Changelog & Milestone Updates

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
