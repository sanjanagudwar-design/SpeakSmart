/**
 * SpeakSmart Automated Verification Suite (npm test)
 * Zero external dependencies — uses Node's built-in assert and fs modules.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { handler } from '../netlify/functions/gemini.js';
import { PronunciationAnalyzer, PRACTICE_SENTENCES, ECHO_DIALOGUES } from '../js/pronunciation.js';
import { APP_CONFIG } from '../js/config.js';

let passed = 0;

function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`  PASS  ${name}`);
    });
}

console.log('Running SpeakSmart test suite...');

await test('Serverless Gemini handler handles OPTIONS preflight (204)', async () => {
  const res = await handler({ httpMethod: 'OPTIONS', headers: {} }, {});
  assert.equal(res.statusCode, 204);
});

await test('Serverless Gemini handler returns health status on GET (200)', async () => {
  const res = await handler({ httpMethod: 'GET', headers: {} }, {});
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.equal(body.ok, true);
  assert.equal(typeof body.hasServerKey, 'boolean');
  assert.ok(body.model);
});

await test('Serverless Gemini handler rejects unsupported HTTP methods (405)', async () => {
  const res = await handler({ httpMethod: 'PUT', headers: {} }, {});
  assert.equal(res.statusCode, 405);
});

await test('Serverless Gemini handler requires API key on POST (401)', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const res = await handler({ httpMethod: 'POST', headers: {}, body: '{}' }, {});
  if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  assert.equal(res.statusCode, 401);
  assert.equal(JSON.parse(res.body).code, 'MISSING_API_KEY');
});

await test('Serverless Gemini handler validates payload contents (400)', async () => {
  const res = await handler({ httpMethod: 'POST', headers: { 'x-gemini-api-key': 'dummy' }, body: '{}' }, {});
  assert.equal(res.statusCode, 400);
});

await test('PronunciationAnalyzer scores exact, empty, and partial transcripts accurately', () => {
  const exact = PronunciationAnalyzer.evaluate('We will visit the water valley.', 'We will visit the water valley.');
  assert.ok(exact.estimatedScore >= 95);
  assert.equal(exact.wordsComparison.every(w => w.status === 'correct'), true);

  const empty = PronunciationAnalyzer.evaluate('Thank you for thinking.', '');
  assert.equal(empty.estimatedScore, 0);
  assert.equal(empty.wordsComparison.every(w => w.status === 'missed'), true);

  const partial = PronunciationAnalyzer.evaluate('She sells seashells smoothly.', 'She sells');
  assert.ok(partial.estimatedScore > 10 && partial.estimatedScore < 80);
});

await test('All 8 locale files exist, parse cleanly, and include complete v2 sections', () => {
  const en = JSON.parse(fs.readFileSync('./locales/en.json', 'utf8'));
  const requiredSections = ['app', 'nav', 'welcome', 'speakRoom', 'soundLab', 'wordbook', 'journey', 'errors'];
  for (const sec of requiredSections) {
    assert.ok(sec in en, `en.json missing section ${sec}`);
  }

  for (const lang of ['hi', 'mr', 'pa', 'te', 'ta', 'bn', 'ur']) {
    const loc = JSON.parse(fs.readFileSync(`./locales/${lang}.json`, 'utf8'));
    for (const sec of requiredSections) {
      assert.ok(sec in loc, `${lang}.json missing section ${sec}`);
    }
    assert.ok(loc.nav.speak && loc.nav.soundLab && loc.nav.wordbook && loc.nav.journey, `${lang}.json missing nav keys`);
  }
});

await test('Config, pronunciation drills, echo dialogues, and PWA assets are present', () => {
  assert.equal(APP_CONFIG.name, 'SpeakSmart');
  assert.equal(APP_CONFIG.languages.length, 7);
  assert.equal(APP_CONFIG.dailyScenarios.length, 6);
  const tracks = new Set();
  for (const sc of APP_CONFIG.dailyScenarios) {
    assert.ok(sc.id && sc.track && sc.label && sc.opening && sc.promptHint, `Invalid scenario ${sc.id}`);
    assert.ok(!/\b(ielts|toefl|pte)\b/i.test(`${sc.label} ${sc.track} ${sc.opening}`), `Scenario ${sc.id} should stay non-exam focused`);
    tracks.add(sc.track);
  }
  assert.ok(tracks.has('Daily English') && tracks.has('Job Interviews') && tracks.has('Workplace & Calls'));
  assert.ok(APP_CONFIG.wordsOfTheDay.length >= 4);
  for (const w of APP_CONFIG.wordsOfTheDay) {
    assert.ok(w.word && w.phonetic && w.partOfSpeech && w.meaning && w.example, `Invalid word ${w.word}`);
  }
  assert.ok(PRACTICE_SENTENCES.length >= 4);
  assert.ok(ECHO_DIALOGUES.length >= 3);
  for (const d of ECHO_DIALOGUES) {
    assert.ok(d.cue && d.sentence && Array.isArray(d.stressGuides), `Invalid echo dialogue ${d.id}`);
  }
  assert.ok(fs.existsSync('./icons/icon-192.png'));
  assert.ok(fs.existsSync('./icons/icon-512.png'));
  const manifest = JSON.parse(fs.readFileSync('./manifest.json', 'utf8'));
  assert.equal(manifest.icons.length, 2);
  assert.equal(manifest.theme_color, '#0B2545');
  assert.equal(manifest.start_url, './');
  const envEx = fs.readFileSync('./.env.example', 'utf8');
  assert.ok(envEx.includes('GEMINI_API_KEY=') && envEx.includes('GEMINI_MODEL=') && envEx.includes('ALLOWED_ORIGIN='));

  // Verify every asset cached in SHELL_ASSETS by sw.js exists on disk
  const swText = fs.readFileSync('./sw.js', 'utf8');
  const blockMatch = swText.match(/SHELL_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(blockMatch, 'Expected SHELL_ASSETS array in sw.js');
  const matches = [...blockMatch[1].matchAll(/'(\.?\/[^']*)'/g)].map(m => m[1]);
  assert.ok(matches.length >= 20, 'Expected cached assets in sw.js');
  for (const rel of matches) {
    if (rel === '/' || rel === './') continue;
    const diskPath = rel.startsWith('./') ? rel : '.' + rel;
    assert.ok(fs.existsSync(diskPath), `Missing sw.js cached asset: ${rel}`);
  }
});

await test('WPM pace analytics, 5-axis skill radar SVG, and Turn Metrics storage work accurately', async () => {
  if (!globalThis.window) globalThis.window = {};
  if (!globalThis.localStorage) {
    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
      clear: () => { store.clear(); }
    };
  }

  const { computeWpmStats, renderSkillRadarSvg } = await import('../js/micro-ux.js');
  const { storage } = await import('../js/storage.js');

  const pace = computeWpmStats('Hello my name is Rahul and I build web apps', 5);
  assert.equal(pace.words, 10);
  assert.equal(pace.wpm, 120);
  assert.equal(pace.label, 'Natural Pace');

  const slowPace = computeWpmStats('Hello there how are you', 10);
  assert.equal(slowPace.wpm, 30);
  assert.equal(slowPace.label, 'Calm & Careful');

  const fastPace = computeWpmStats(Array(35).fill('word').join(' '), 10);
  assert.equal(fastPace.wpm, 210);
  assert.equal(fastPace.label, 'Quick Pace');

  const svg = renderSkillRadarSvg({
    fluency: 72,
    vocabulary: 60,
    grammar: 80,
    pronunciation: 68,
    confidence: 75
  });
  assert.ok(svg.includes('<svg') && svg.includes('<polygon') && svg.includes('Fluency') && svg.includes('Clarity'));

  storage.recordTurnMetrics({
    wpm: 120,
    wordCount: 16,
    grammarScore: 84,
    scenarioId: 'interview-intro'
  });
  const data = storage.get();
  assert.equal(storage.getAverageWpm(), 120);
  assert.ok(data.stats.completedScenarios.includes('interview-intro'));
  assert.ok(data.skills.grammar >= 40 && data.skills.fluency >= 40);
});

await test('Multi-account auth supports Create Account, Login, isolated storage, and Logout', async () => {
  if (!globalThis.document) {
    globalThis.document = {
      documentElement: { lang: 'en', dir: 'ltr' },
      body: { classList: { add() {}, remove() {} } }
    };
  }
  const { auth } = await import('../js/auth.js');
  const { storage } = await import('../js/storage.js');

  // Create Account #1
  const u1 = await auth.createAccount({
    name: 'Aarav Patil',
    email: 'aarav@example.com',
    password: 'password123'
  });
  assert.equal(u1.name, 'Aarav Patil');
  assert.equal(auth.getCurrentUser().email, 'aarav@example.com');
  assert.equal(storage.get().profile.nativeLanguage, 'en');
  storage.addVocabularyWord({ word: 'Eloquent', meaning: 'Fluent and persuasive', example: 'She is eloquent.' });
  assert.ok(storage.get().vocabulary.some(v => v.word === 'Eloquent'));

  // Reject duplicate email or wrong password
  await assert.rejects(() => auth.createAccount({
    name: 'Dup User',
    email: 'aarav@example.com',
    password: 'password123'
  }));
  await assert.rejects(() => auth.login({ email: 'aarav@example.com', password: 'wrongpass' }));

  // Create Account #2 and confirm isolated storage
  const u2 = await auth.createAccount({
    name: 'Priya Nair',
    email: 'priya@example.com',
    password: 'secret456'
  });
  assert.equal(u2.name, 'Priya Nair');
  assert.ok(!storage.get().vocabulary.some(v => v.word === 'Eloquent'), 'User #2 should have isolated wordbook');

  // Log back into Account #1 and verify vocabulary is restored
  await auth.login({ email: 'aarav@example.com', password: 'password123' });
  assert.ok(storage.get().vocabulary.some(v => v.word === 'Eloquent'));

  // Logout back to guest
  await auth.logout();
  assert.equal(auth.getCurrentUser(), null);
});

await test('ai.coachMinimalTurn requests brief 1-sentence interview prompt and parses silent feedback', async () => {
  const { ai } = await import('../js/ai.js');
  const origFetch = globalThis.fetch;
  let capturedBody = null;
  globalThis.fetch = async (_url, opts) => {
    capturedBody = JSON.parse(opts.body);
    return {
      ok: true,
      async json() {
        return {
          text: JSON.stringify({
            reply: 'Got it. What was the biggest challenge in that project?',
            replyScaffolds: [
              { english: 'The toughest part was...', nativeHint: 'सबसे कठिन हिस्सा...' }
            ],
            feedback: {
              nicelyDone: ['Clear timeline summary'],
              grammarScore: 82,
              correction: 'Use "worked on" instead of "worked in" for projects.',
              pronunciationTip: 'Keep final -d clear in "managed".',
              betterSentence: 'I led a three-person team to deliver the release early.',
              vocabWord: {
                word: 'Deliverable',
                meaning: 'A tangible milestone or output completed for a project.',
                nativeMeaning: 'परियोजना का मुख्य परिणाम',
                example: 'We completed every deliverable ahead of Friday.'
              }
            }
          })
        };
      }
    };
  };

  try {
    const res = await ai.coachMinimalTurn({
      userMessage: 'I worked in a small project last year.',
      history: [],
      nativeLanguage: 'Hindi',
      level: 'Basic',
      role: 'IT / Software Interviewer',
      scenarioLabel: 'Interview Intro'
    });
    assert.ok(capturedBody.systemInstruction.includes('maximum 16 words'));
    assert.ok(capturedBody.systemInstruction.includes('IT / Software Interviewer'));
    assert.ok(res.reply.split(/\s+/).length <= 16);
    assert.equal(res.feedback.vocabWord.word, 'Deliverable');
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('Portfolio Demo scope isolates data and enables labeled demo previews only when ?demo=1/session is active', async () => {
  const { storage } = await import('../js/storage.js');
  const { ai, isPortfolioDemoActive } = await import('../js/ai.js');

  const sessionMap = new Map();
  const prevWindow = globalThis.window;
  const prevSessionStorage = globalThis.sessionStorage;
  const origFetch = globalThis.fetch;

  const mockSessionStorage = {
    getItem: k => (sessionMap.has(k) ? sessionMap.get(k) : null),
    setItem: (k, v) => sessionMap.set(k, String(v)),
    removeItem: k => sessionMap.delete(k)
  };
  globalThis.sessionStorage = mockSessionStorage;
  globalThis.window = {
    location: { search: '' },
    sessionStorage: mockSessionStorage
  };
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    async json() {
      return { code: 'MISSING_API_KEY', error: 'Missing key' };
    }
  });

  try {
    // 1. Seed a real guest word before entering demo
    storage.addVocabularyWord({ word: 'Persevere', meaning: 'Keep trying steadily.', example: 'We persevere daily.' });
    assert.equal(isPortfolioDemoActive(), false);

    // Normal mode must NEVER silently return simulated replies
    ai.serverReady = false;
    await assert.rejects(() => ai.coachEnglishTurn({ userMessage: 'Hello coach' }));

    // 2. Activate Portfolio Demo strictly via ?demo=1 query
    globalThis.window.location.search = '?demo=1';
    storage.enableDemoScope();
    assert.equal(isPortfolioDemoActive(), true);
    assert.equal(storage.get().profile.name, 'Demo Visitor');
    assert.ok(storage.get().stats.streak >= 5);

    const demoReply = await ai.coachEnglishTurn({ userMessage: 'I prepared my project demo for recruiters.' });
    assert.equal(demoReply.isDemoSimulated, true);
    assert.ok(demoReply.reply && demoReply.feedback?.vocabWord?.word);

    // 3. Normal URL (without ?demo=1) + Exit Demo cleanly restores normal storage
    globalThis.window.location.search = '';
    storage.exitDemoScope();
    assert.equal(isPortfolioDemoActive(), false);
    assert.ok(storage.get().vocabulary.some(v => v.word === 'Persevere'));
  } finally {
    globalThis.window = prevWindow;
    globalThis.sessionStorage = prevSessionStorage;
    globalThis.fetch = origFetch;
    ai.serverReady = null;
  }
});

await test('Static hosting (GitHub Pages) skips /api/gemini 404, routes user localApiKey to Gemini REST, and supports demo transcribeAudio', async () => {
  const { storage } = await import('../js/storage.js');
  const { ai } = await import('../js/ai.js');

  const sessionMap = new Map();
  const prevWindow = globalThis.window;
  const prevSessionStorage = globalThis.sessionStorage;
  const origFetch = globalThis.fetch;

  const mockSessionStorage = {
    getItem: k => (sessionMap.has(k) ? sessionMap.get(k) : null),
    setItem: (k, v) => sessionMap.set(k, String(v)),
    removeItem: k => sessionMap.delete(k)
  };
  globalThis.sessionStorage = mockSessionStorage;
  globalThis.window = {
    location: { search: '', hostname: 'sanjanagudwar-design.github.io', protocol: 'https:' },
    sessionStorage: mockSessionStorage
  };

  let fetchedUrls = [];
  let fetchedHeaders = null;
  globalThis.fetch = async (url, opts = {}) => {
    fetchedUrls.push(String(url));
    fetchedHeaders = opts.headers || null;
    return {
      ok: true,
      async json() {
        return {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  reply: 'Direct browser Gemini call worked!',
                  feedback: {
                    nicelyDone: ['Clear grammar'],
                    correction: 'None needed.',
                    pronunciationTip: 'Keep crisp ending sounds.',
                    betterSentence: 'I tested direct browser key support cleanly.',
                    vocabWord: { word: 'Resilient', meaning: 'Recovers reliably', nativeMeaning: 'Reliable', example: 'Resilient apps handle static hosts.' }
                  }
                })
              }]
            }
          }]
        };
      }
    };
  };

  try {
    // 1. No /api/gemini GET request should fire on github.io
    storage.update(d => { d.settings.localApiKey = ''; });
    const health = await ai.checkHealth();
    assert.equal(health.ready, false);
    assert.equal(health.staticHost, true);
    assert.equal(fetchedUrls.length, 0);

    // 2. Without local key and outside demo mode, reject with clear message
    await assert.rejects(() => ai.coachEnglishTurn({ userMessage: 'Hello' }), /GitHub Pages/);

    // 3. With user-provided localApiKey, route straight to generativelanguage.googleapis.com?key=...
    storage.update(d => { d.settings.localApiKey = 'user_test_key_123'; });
    const directRes = await ai.coachEnglishTurn({ userMessage: 'Hello' });
    assert.equal(directRes.reply, 'Direct browser Gemini call worked!');
    assert.ok(fetchedUrls.some(u => u.includes('generativelanguage.googleapis.com') && u.includes('key=user_test_key_123')));

    // 4. Explicit opt-in Offline Practice Mode works with isOfflineSimulated=true and turns off cleanly
    storage.update(d => {
      d.settings.localApiKey = '';
      d.settings.offlineMode = true;
    });
    const offlineRes = await ai.coachEnglishTurn({ userMessage: 'Hello offline coach' });
    assert.equal(offlineRes.isOfflineSimulated, true);
    assert.equal(offlineRes.isDemoSimulated, false);
    storage.update(d => { d.settings.offlineMode = false; });

    // 5. Inside Demo Mode (?demo=1), transcribeAudio works without calling network
    storage.update(d => { d.settings.localApiKey = ''; });
    globalThis.window.location.search = '?demo=1';
    storage.enableDemoScope();
    fetchedUrls = [];
    const transcript = await ai.transcribeAudio(null);
    assert.ok(transcript.length > 10);
    assert.equal(fetchedUrls.length, 0);
    globalThis.window.location.search = '';
    storage.exitDemoScope();
  } finally {
    storage.update(d => {
      d.settings.localApiKey = '';
      d.settings.offlineMode = false;
    });
    globalThis.window = prevWindow;
    globalThis.sessionStorage = prevSessionStorage;
    globalThis.fetch = origFetch;
    ai.serverReady = null;
  }
});

await test('Video Walkthrough page (demo.html), 6-step Tour, and Natural Human Voice ranking work cleanly', async () => {
  assert.ok(fs.existsSync('demo.html'), 'Missing demo.html video tour page');

  const { DEMO_CHAPTERS } = await import('../js/demo-player.js');
  assert.equal(DEMO_CHAPTERS.length, 6);
  assert.deepEqual(
    DEMO_CHAPTERS.map(c => c.route),
    ['home', 'speak', 'interview', 'sound-lab', 'wordbook', 'journey']
  );

  const { TOUR_STEPS } = await import('../js/demo-tour.js');
  assert.equal(TOUR_STEPS.length, 6);
  assert.deepEqual(
    TOUR_STEPS.map(s => s.route),
    ['home', 'speak', 'interview', 'sound-lab', 'wordbook', 'journey']
  );

  const { speech, pcm16Base64ToWavBytes } = await import('../js/speech.js');
  const neuralVoice = { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN', localService: false };
  const googleVoice = { name: 'Google US English', lang: 'en-US', localService: false };
  const roboticVoice = { name: 'Microsoft Ravi Desktop - English (India)', lang: 'en-IN', localService: true };
  const neuralScore = speech.scoreNaturalVoice(neuralVoice);
  const googleScore = speech.scoreNaturalVoice(googleVoice);
  const roboticScore = speech.scoreNaturalVoice(roboticVoice);
  assert.ok(neuralScore > roboticScore, 'Neural human voice must rank above legacy robotic SAPI voice');
  assert.ok(googleScore > roboticScore, 'Google voice must rank above legacy robotic SAPI voice');
  assert.equal(speech.isHumanVoice(neuralVoice), true);
  assert.equal(speech.isHumanVoice(roboticVoice), false);

  // Verify PCM-16 -> RIFF/WAVE header conversion for Gemini native human audio
  const samplePcm = Buffer.from([0, 0, 120, 0]).toString('base64');
  const wavBytes = pcm16Base64ToWavBytes(samplePcm, 'audio/L16;codec=pcm;rate=24000');
  assert.equal(String.fromCharCode(wavBytes[0], wavBytes[1], wavBytes[2], wavBytes[3]), 'RIFF');
  assert.equal(String.fromCharCode(wavBytes[8], wavBytes[9], wavBytes[10], wavBytes[11]), 'WAVE');
  assert.equal(wavBytes.length, 48);

  // Verify serverless gemini handler forwards AUDIO TTS requests cleanly
  const prevGeminiFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.ok(String(url).includes('gemini-2.5-flash-preview-tts'));
    return {
      ok: true,
      async json() {
        return {
          candidates: [{
            content: {
              parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: samplePcm } }]
            }
          }]
        };
      }
    };
  };
  try {
    const audioRes = await handler({
      httpMethod: 'POST',
      headers: { 'x-gemini-api-key': 'dummy_key' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Hello' }] }],
        generationConfig: { responseModalities: ['AUDIO'] }
      })
    }, {});
    assert.equal(audioRes.statusCode, 200);
    const audioJson = JSON.parse(audioRes.body);
    assert.equal(audioJson.inlineData.data, samplePcm);
  } finally {
    globalThis.fetch = prevGeminiFetch;
  }
});

console.log(`\nAll ${passed} tests passed!`);
