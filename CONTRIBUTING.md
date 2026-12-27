# Contributing to SpeakSmart

Thank you for your interest in improving **SpeakSmart** — a voice-first, privacy-first AI English Coach & Mock Interview Studio built by **Sanjana Gudwar**.

## Getting Started

1. **Fork & clone** the repository:
   ```bash
   git clone https://github.com/sanjanagudwar-design/SpeakSmart.git
   cd SpeakSmart
   ```
2. **Configure environment (optional for offline UI work):**
   ```bash
   cp .env.example .env
   ```
   Add your `GEMINI_API_KEY` to `.env` if you want live `/api/gemini` responses locally.
3. **Start the local dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in **Google Chrome** or **Microsoft Edge**.

## Running Tests

Before opening a pull request, make sure the automated test suite passes:

```bash
npm test
```

## Guidelines

- **Keep it zero-dependency:** SpeakSmart uses pure HTML, CSS, and ES Modules with no bundler step required.
- **Protect user privacy:** Never expose API keys in client code, commits, or exported JSON backups.
- **Keep PRs focused:** Submit one clear fix or enhancement per pull request with a brief description of what changed and how you verified it.
- **Respect the license:** Contributions are released under the [MIT License](./LICENSE).
