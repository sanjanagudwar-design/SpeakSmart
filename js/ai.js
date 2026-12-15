/**
 * SpeakSmart - AI Gateway Module (Google Gemini)
 * Communicates with the Netlify serverless function.
 * Enforces structured feedback: One correction, one pronunciation tip,
 * one better sentence, and one vocabulary word saved.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';

function isStaticHosting() {
  if (typeof window === 'undefined') return false;
  try {
    const host = window.location?.hostname || '';
    const proto = window.location?.protocol || '';
    return host.endsWith('.github.io') || proto === 'file:';
  } catch (e) {
    return false;
  }
}

export function isOfflinePracticeEnabled() {
  try {
    return Boolean(storage.get().settings?.offlineMode);
  } catch (e) {
    return false;
  }
}

class AiService {
  constructor() {
    this.endpoint = APP_CONFIG.apiEndpoint;
    this.serverReady = null;
  }

  async checkHealth() {
    const hasLocalKey = Boolean(storage.get().settings.localApiKey);
    if (isStaticHosting()) {
      this.serverReady = false;
      return {
        ready: hasLocalKey,
        source: hasLocalKey ? 'local' : 'none',
        model: 'gemini-2.5-flash',
        staticHost: true
      };
    }
    try {
      const res = await fetch(this.endpoint, { method: 'GET' });
      if (!res.ok) {
        this.serverReady = false;
        return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', model: null };
      }
      const data = await res.json();
      this.serverReady = Boolean(data.hasServerKey);
      const ready = Boolean(data.hasServerKey || hasLocalKey);
      return {
        ready,
        source: data.hasServerKey ? 'server' : (hasLocalKey ? 'local' : 'none'),
        model: data.model || null
      };
    } catch (e) {
      this.serverReady = false;
      return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', model: null };
    }
  }

  /**
   * Simulated coaching is permitted ONLY when the user explicitly opts into
   * Offline Practice Mode when no live Gemini key is configured.
   * Normal mode NEVER fakes AI replies silently.
   */
  async shouldUseDemoSimulator() {
    if (!isOfflinePracticeEnabled()) return false;
    if (Boolean(storage.get().settings.localApiKey)) return false;
    if (this.serverReady === null) {
      await this.checkHealth();
    }
    return !this.serverReady;
  }

  getSimulationFlags() {
    return {
      isOfflineSimulated: isOfflinePracticeEnabled()
    };
  }

  async hasLiveAiConfigured() {
    if (isOfflinePracticeEnabled()) return true;
    if (Boolean(storage.get().settings.localApiKey)) return true;
    if (this.serverReady === null) {
      await this.checkHealth();
    }
    return this.serverReady === true;
  }

  async callGeminiDirectWithUserKey({ localKey, contents, systemInstruction, generationConfig }) {
    const cleanKey = encodeURIComponent(String(localKey || '').trim());
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${cleanKey}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents,
          systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
          generationConfig: {
            ...generationConfig,
            maxOutputTokens: 4096,
            thinkingConfig: { thinkingBudget: 0 }
          }
        })
      });
    } catch (networkErr) {
      throw new Error('Could not reach Gemini AI from browser. Check your internet connection.');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const apiMsg = data?.error?.message || `Gemini API returned ${res.status}.`;
      throw new Error(apiMsg);
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map(p => p.text || '').join('');
    if (!text) {
      throw new Error('Gemini returned an empty response. Try speaking again.');
    }
    return text;
  }

  async callGemini({ contents, systemInstruction, temperature = 0.7, responseMimeType = 'application/json' }) {
    const localKey = storage.get().settings.localApiKey;
    const generationConfig = {
      temperature,
      maxOutputTokens: 4096,
      thinkingConfig: { thinkingBudget: 0 }
    };
    if (responseMimeType) {
      generationConfig.responseMimeType = responseMimeType;
    }

    if (isStaticHosting()) {
      if (localKey) {
        return this.callGeminiDirectWithUserKey({ localKey, contents, systemInstruction, generationConfig });
      }
      throw new Error('GitHub Pages hosts static files only (no server Gemini API key). Deploy on Netlify with GEMINI_API_KEY, paste your Gemini key in Journey > Settings, or click Practice Offline.');
    }

    const headers = {
      'Content-Type': 'application/json'
    };

    if (localKey) {
      headers['x-gemini-api-key'] = localKey;
    }

    let response;
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents,
          systemInstruction,
          generationConfig
        })
      });
    } catch (networkErr) {
      if (localKey) {
        return this.callGeminiDirectWithUserKey({ localKey, contents, systemInstruction, generationConfig });
      }
      throw new Error('AI service network connection failed. Please check your internet connection.');
    }

    if (!response.ok) {
      if ((response.status === 404 || response.status === 405)) {
        if (localKey) {
          return this.callGeminiDirectWithUserKey({ localKey, contents, systemInstruction, generationConfig });
        }
        throw new Error('This deployment has no AI backend server. Deploy on Netlify with GEMINI_API_KEY, add your Gemini key in Journey > Settings, or click Practice Offline.');
      }
      let errMsg = 'AI is unavailable, try again.';
      try {
        const errJson = await response.json();
        if (errJson.code === 'MISSING_API_KEY') {
          errMsg = 'AI Key not configured on server. Add GEMINI_API_KEY in Netlify, add your key in Journey > Settings, or click Practice Offline.';
        } else if (errJson.error) {
          errMsg = errJson.error;
        }
      } catch (e) {
        // use default errMsg
      }
      throw new Error(errMsg);
    }

    const data = await response.json();
    return data.text || '';
  }

  /**
   * AI Coach (English Only) Turn
   * Returns: { reply, feedback: { correction, pronunciationTip, betterSentence, vocabWord: { word, meaning, nativeMeaning, example } } }
   */
  async coachEnglishTurn({ userMessage, history = [], level = 'Basic' }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoCoachReply({ userMessage, history, level }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `You are "SpeakSmart AI Coach", a warm, encouraging, 1-on-1 English speaking mentor.
Learner level: ${level}.

CRITICAL INSTRUCTIONS (100% ENGLISH-TO-ENGLISH):
1. Respond to the user's conversation naturally in clear, everyday English. Keep your conversational reply concise (2 sentences) and end with a relevant follow-up question to keep the user speaking.
2. Provide 2 short, natural "replyScaffolds" (sentence starters in English to help the learner reply without freezing, each with a concise plain-English cue).
3. All explanations, corrections, tips, and vocabulary notes MUST be in clear, simple English (never non-English scripts).
4. Provide structured coaching feedback in EXACTLY this JSON format:
- nicelyDone: 1-2 short positive points of what the learner expressed well.
- grammarScore: integer 1-100 estimating sentence clarity & grammar accuracy.
- correction: one specific grammar or phrasing fix explained in simple English (or praise if flawless).
- pronunciationTip: one short clarity tip (e.g. 'v' vs 'w', 'th' sound, clear word endings, syllable stress).
- betterSentence: one cleaner, more natural English version of what the learner said.
- vocabWord: one useful everyday or workplace word with a simple English definition and synonym/cue.

Your response MUST be valid JSON formatted with no markdown fences, matching this structure:
{
  "reply": "Conversational reply in English to keep the dialogue flowing",
  "replyScaffolds": [
    { "english": "Usually, I like to...", "nativeHint": "Talk about your routine" },
    { "english": "One thing I noticed was...", "nativeHint": "Share an example" }
  ],
  "feedback": {
    "nicelyDone": [
      "Clear verb choice and polite tone"
    ],
    "grammarScore": 78,
    "correction": "One concise grammar tip explained in simple English",
    "pronunciationTip": "One short pronunciation/clarity tip in English",
    "betterSentence": "One more natural, polished sentence in English",
    "vocabWord": {
      "word": "Target English Word",
      "meaning": "Simple 1-sentence English definition",
      "nativeMeaning": "Short 2-3 word plain-English synonym",
      "example": "Natural example sentence using the word"
    }
  }
}`;

    // Convert history into Gemini contents format
    const contents = [];
    history.slice(-8).forEach(msg => {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    });
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Minimalist Live Speaking / Mock Interview Turn
   * Speaks ONLY 1 short sentence (6-16 words max) like a real interviewer,
   * while silently logging coaching insights for the end-of-session report.
   */
  async coachMinimalTurn({ userMessage, history = [], level = 'Basic', role = 'General HR Interviewer', scenarioLabel = 'Mock Job Interview' }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoMinimalTurn({ userMessage, history, role, scenarioLabel }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `You are a realistic ${role} conducting a live English spoken session (${scenarioLabel}).
Learner level: ${level}. Language: 100% English-to-English.

STRICT LIVE INTERVIEW / MINIMAL AI RULES:
1. Your spoken "reply" MUST be ultra-brief: ONLY 1 short sentence (maximum 16 words).
2. Act like a real human interviewer or minimal speaking partner: do NOT praise at length, do NOT lecture, do NOT teach grammar out loud, do NOT give multi-sentence replies.
3. Ask ONLY one crisp, natural follow-up question (optionally preceded by a 1-3 word neutral acknowledgment like "Got it." or "Okay.").
4. Keep "replyScaffolds" to 2 ultra-short 3-5 word English starter cues.
5. Silently evaluate the learner's English in clear English inside "feedback" (never mention these notes inside "reply") so the end-of-call report shows what to keep and what to fix.

Return ONLY valid JSON with no markdown fences:
{
  "reply": "One short sentence (max 16 words) asking the next focused question.",
  "replyScaffolds": [
    { "english": "In my last role, I...", "nativeHint": "Share specific experience" },
    { "english": "The main result was...", "nativeHint": "Highlight measurable outcome" }
  ],
  "feedback": {
    "nicelyDone": [
      "One specific strength noticed in this answer"
    ],
    "grammarScore": 78,
    "correction": "One concise fix explained in simple English for the post-call report",
    "pronunciationTip": "One clarity/delivery tip in simple English for the post-call report",
    "betterSentence": "One stronger, interview-ready English phrasing of what the learner said",
    "vocabWord": {
      "word": "Power Word",
      "meaning": "Clear English meaning",
      "nativeMeaning": "Short synonym",
      "example": "Natural interview example sentence"
    }
  }
}`;

    const contents = [];
    history.slice(-10).forEach(msg => {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    });
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    const rawResponse = await this.callGemini({ contents, systemInstruction, temperature: 0.55 });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Bilingual AI Coach Turn
   * If the user speaks/types in native language or English:
   * Returns: { reply, translationToEnglish, explanationInNative, feedback: {...} }
   */
  async coachBilingualTurn({ userMessage, history = [], nativeLanguage = 'Hindi', level = 'Basic' }) {
    const systemInstruction = `You are "SpeakSmart Bilingual AI Coach" for Indian learners.
Learner level: ${level}.
Learner's native language: ${nativeLanguage}.

CRITICAL INSTRUCTIONS:
1. The learner may speak or type in English, ${nativeLanguage}, or mixed Hinglish.
2. Always produce an English conversational reply to practice listening.
3. If the user used ${nativeLanguage} or mixed language, provide the exact English translation of what they meant to say so they learn how to express it in English.
4. Explain the key concepts and tips in ${nativeLanguage} for clear understanding.
5. Provide the mandatory structured feedback.

Return ONLY a valid JSON object matching this schema:
{
  "reply": "Conversational response in English",
  "nativeExplanation": "Friendly explanation and guidance in ${nativeLanguage}",
  "userTranslation": "How to say the user's input in fluent natural English (or null if user already spoke full natural English)",
  "replyScaffolds": [
    { "english": "Actually, I think that...", "nativeHint": "Short hint in ${nativeLanguage}" },
    { "english": "In my opinion...", "nativeHint": "Short hint in ${nativeLanguage}" }
  ],
  "feedback": {
    "nicelyDone": [
      "1 short positive praise of what the learner expressed well"
    ],
    "grammarScore": 76,
    "correction": "One concise grammar or phrasing correction explained in ${nativeLanguage}",
    "pronunciationTip": "One pronunciation tip in ${nativeLanguage}",
    "betterSentence": "One better alternative sentence in English",
    "vocabWord": {
      "word": "Target English Word",
      "meaning": "English meaning",
      "nativeMeaning": "Meaning in ${nativeLanguage}",
      "example": "Example sentence in English"
    }
  }
}`;

    const contents = [];
    history.slice(-8).forEach(msg => {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    });
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Job Interview Practice Turn
   */
  async interviewTurn({ industry, questionNumber, userMessage, history = [], nativeLanguage = 'Hindi' }) {
    if (await this.shouldUseDemoSimulator()) {
      return this.buildDemoInterviewTurn({ industry, questionNumber, userMessage });
    }
    const systemInstruction = `You are a professional HR Interviewer at a top company in India conducting an interview for the "${industry}" sector.
Native language for tips: ${nativeLanguage}.
Current question index: ${questionNumber}.

INSTRUCTIONS:
1. Evaluate the candidate's response.
2. Give a brief, constructive tip in ${nativeLanguage} for improving their answer (clarity, structure, STAR method).
3. If not at the final question, ask the next realistic interview question in English.
4. If at the end or if the user requests summary, provide a final assessment.

Return ONLY a valid JSON object:
{
  "acknowledgment": "Professional reaction to candidate's answer in English",
  "tip": "Constructive HR tip on this answer explained in ${nativeLanguage}",
  "nextQuestion": "The next interview question in English (or null if interview complete)",
  "isFinished": ${questionNumber >= 4}
}`;

    const contents = [];
    history.slice(-6).forEach(msg => {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    });
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Final Interview Performance Report
   */
  async generateInterviewReport({ industry, transcript, nativeLanguage = 'Hindi' }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoInterviewReport({ industry, transcript }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `You are an expert HR evaluation panelist in India.
Analyze the following mock interview transcript for the "${industry}" industry.
Candidate's native language: ${nativeLanguage}.

Generate a comprehensive performance report with:
1. Overall readiness score out of 100.
2. 3 key strengths demonstrated.
3. 3 specific recommended fixes / improvements explained in ${nativeLanguage}.
4. Final encouraging verdict.

Return ONLY valid JSON:
{
  "readinessScore": 82,
  "strengths": ["Clear communication of past projects", "Good positive attitude", "Relevant industry terms used"],
  "fixes": ["Avoid starting answers with 'basically' or 'actually'", "Use the STAR technique (Situation, Task, Action, Result) for behavioral questions", "Maintain steady speaking pace without trailing off"],
  "verdict": "Encouraging final summary in English and ${nativeLanguage}"
}`;

    const contents = [{
      role: 'user',
      parts: [{ text: `Interview Transcript:\n${JSON.stringify(transcript, null, 2)}` }]
    }];

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Pronunciation Feedback & Tips
   */
  async evaluatePronunciation({ targetSentence, userTranscript, phoneticScore }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoPronunciationFeedback({ targetSentence, userTranscript, phoneticScore }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `You are an encouraging English speech and pronunciation coach.
Target sentence: "${targetSentence}"
Spoken transcript captured: "${userTranscript}"
Phonetic similarity estimate: ${phoneticScore}%

Evaluate where clarity can improve (e.g. vowel length, syllable stress, v vs w, th vs d/t, crisp consonant endings). Explain mouth/tongue positioning in clear, simple English only.

Return ONLY valid JSON:
{
  "estimatedScore": ${phoneticScore},
  "feedback": "Short feedback on clarity and rhythm in English",
  "tips": "Specific mouth movement and syllable advice in simple English",
  "problemWords": ["Word1", "Word2"]
}`;

    const contents = [{
      role: 'user',
      parts: [{ text: `Evaluate this pronunciation attempt.` }]
    }];

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Doubt Solver (English-to-English Grammar, Usage & Vocabulary)
   */
  async solveDoubt({ question }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoDoubtAnswer({ question }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `You are "SpeakSmart Doubt Solver", a practical English speaking & grammar coach.
Explain the learner's grammar, word-choice, or workplace phrasing question in simple, crystal-clear English (100% English-to-English) with practical everyday examples.

Return ONLY valid JSON:
{
  "directAnswer": "Clear, direct answer in simple plain English",
  "englishExamples": [
    { "sentence": "Example sentence 1", "meaning": "When/how to use this phrasing" },
    { "sentence": "Example sentence 2", "meaning": "When/how to use this phrasing" }
  ],
  "commonMistake": "A common mistake speakers make with this rule and how to fix it",
  "proTip": "A short memorable rule of thumb"
}`;

    const contents = [{
      role: 'user',
      parts: [{ text: question }]
    }];

    const rawResponse = await this.callGemini({ contents, systemInstruction });
    return this.cleanAndParseJson(rawResponse);
  }

  /**
   * Instant Word Lookup for Tap-Any-Word Popover
   */
  async lookupWord({ word }) {
    if (await this.shouldUseDemoSimulator()) {
      return { ...this.buildDemoWordLookup({ word }), ...this.getSimulationFlags() };
    }
    const systemInstruction = `Define the English word "${word}" concisely for an English learner using simple English only.
Return ONLY valid JSON:
{
  "word": "${word}",
  "meaning": "Simple 1-sentence English definition",
  "nativeMeaning": "Short 2-3 word synonym in plain English",
  "example": "One short everyday English sentence using ${word}"
}`;

    const contents = [{
      role: 'user',
      parts: [{ text: `Define "${word}"` }]
    }];

    const rawResponse = await this.callGemini({ contents, systemInstruction, temperature: 0.3 });
    return this.cleanAndParseJson(rawResponse);
  }

  async synthesizeHumanSpeech(text, voiceName = 'Aoede') {
    const cleanText = String(text || '').trim().slice(0, 1200);
    if (!cleanText) return null;

    const localKey = (storage.get().settings?.localApiKey || '').trim();
    if (!localKey && this.serverReady !== true) {
      return null;
    }

    const contents = [{
      role: 'user',
      parts: [{ text: `Speak this warmly, naturally, and conversationally like a supportive human mentor: ${cleanText}` }]
    }];

    const generationConfig = {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName
          }
        }
      }
    };

    if (localKey && (isStaticHosting() || this.serverReady !== true)) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(localKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, generationConfig })
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      const inline = (data?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data)?.inlineData;
      return inline || null;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (localKey) headers['x-gemini-api-key'] = localKey;
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ contents, generationConfig })
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data?.inlineData || null;
  }

  /**
   * Transcribes recorded mic audio via Gemini multimodal input (fallback when Web Speech API is unavailable).
   */
  async transcribeAudio(audioBlob, mimeType = 'audio/webm', languageHint = 'English (India)') {
    if (await this.shouldUseDemoSimulator()) {
      return 'I am practicing my spoken English project update in this interactive demo.';
    }
    const base64Audio = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(audioBlob);
    });

    const cleanMime = (mimeType || 'audio/webm').split(';')[0];
    const contents = [{
      role: 'user',
      parts: [
        {
          inlineData: {
            mimeType: cleanMime,
            data: base64Audio
          }
        },
        {
          text: `Transcribe exactly what the speaker said in this audio clip (language context: ${languageHint}). Return ONLY the plain spoken transcript text with no quotes or extra commentary. If the audio is silent or unintelligible, return an empty string.`
        }
      ]
    }];

    const transcript = await this.callGemini({
      contents,
      systemInstruction: 'You are an accurate speech-to-text transcriber. Output only the exact spoken words.',
      temperature: 0.1,
      responseMimeType: 'text/plain'
    });

    return (transcript || '').trim();
  }

  stripDemoContextPrefix(text = '') {
    return String(text || '').replace(/^(?:\[Scenario:[^\]]*\]\s*)+/i, '').trim();
  }

  buildDemoCoachReply({ userMessage = '', history = [], level = 'Basic' }) {
    const clean = this.stripDemoContextPrefix(userMessage);
    const lower = clean.toLowerCase();
    const turnCount = history.filter(m => m.sender === 'user').length;
    const loweredFirst = clean.startsWith('I ') || clean === 'I'
      ? clean
      : `${clean.charAt(0).toLowerCase()}${clean.slice(1)}`;

    let reply = "That's a very clear point! How did you decide on that approach, and what stood out most to you?";
    let correction = "Good sentence structure! Keep verbs in consistent tense throughout the thought.";
    let betterSentence = clean.length > 10
      ? `Overall, ${loweredFirst.replace(/[.!?]*$/, '')}, which helped us deliver smoothly.`
      : 'Overall, I handled the situation calmly and focused on clear communication.';
    let vocabWord = {
      word: 'Articulate',
      meaning: 'To express ideas clearly and fluently in speech.',
      nativeMeaning: 'Clear expression',
      example: 'She was able to articulate her solution during the stand-up call.'
    };

    if (/(audible|hear me|can you hear)/.test(lower)) {
      reply = "Yes, I hear you loud and clear! Tell me how your day has been going or what topic you want to practice today.";
      correction = 'Nice quick audio check! For polished workplace calls, you can also ask: "Am I audible clearly?"';
      betterSentence = 'Hello, am I coming through clearly on your end?';
      vocabWord = {
        word: 'Audible',
        meaning: 'Loud and clear enough to be heard easily.',
        nativeMeaning: 'Clearly heard',
        example: 'Please let me know if my voice is audible before I start the demo.'
      };
    } else if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lower) || /(speak with me|talk with me|how are you)/.test(lower)) {
      reply = "Hello! Great to speak with you. I'm ready to practice—tell me in 2 sentences what you're working on or preparing for today.";
      correction = 'Warm opening! Adding a specific topic right after your greeting keeps conversations flowing effortlessly.';
      betterSentence = "Hello! I'd love to practice a quick everyday conversation with you.";
      vocabWord = {
        word: 'Engage',
        meaning: 'To actively start and sustain an interesting conversation.',
        nativeMeaning: 'Connect actively',
        example: 'Asking a follow-up question helps you engage listeners right away.'
      };
    } else if (/(interview|job|role|project|team|work|manager|office|client)/.test(lower)) {
      reply = "Strong real-world example! What measurable result or feedback did your team get after that?";
      vocabWord = {
        word: 'Ownership',
        meaning: 'Taking responsibility for finishing a task from start to finish.',
        nativeMeaning: 'Accountability',
        example: 'I took complete ownership of testing the release before launch.'
      };
    } else if (/(did not|didn't went|more better|revert back|discuss about|cope up)/.test(lower)) {
      reply = "I understood your point right away! Let's sharpen one small phrase and keep going—what happened next?";
      correction = 'Avoid common Indian-English slips like "discuss about" (use "discuss"), "more better" (use "much better"), or "did not went" (use "did not go").';
      vocabWord = {
        word: 'Concise',
        meaning: 'Giving plenty of information clearly in just a few words.',
        nativeMeaning: 'Brief and clear',
        example: 'A concise status update keeps team meetings fast and productive.'
      };
    } else if (turnCount >= 1) {
      reply = "Nice pacing! Try adding one concrete example or detail to make your explanation even more vivid.";
      vocabWord = {
        word: 'Momentum',
        meaning: 'Steady forward progress that makes continuing easier.',
        nativeMeaning: 'Steady progress',
        example: 'Short daily practice builds real speaking momentum in two weeks.'
      };
    }

    return {
      isDemoSimulated: true,
      reply,
      replyScaffolds: [
        { english: 'The biggest takeaway was...', nativeHint: 'Highlight main result' },
        { english: 'For instance, last week I...', nativeHint: 'Add a quick example' }
      ],
      feedback: {
        nicelyDone: [
          `Natural ${level.toLowerCase()} sentence flow and clear intent.`,
          'Direct phrasing that stays easy for listeners to follow.'
        ],
        grammarScore: 81,
        correction,
        pronunciationTip: 'Keep your final consonant sounds crisp (like -t, -d, and -s) and pause slightly after transition words.',
        betterSentence,
        vocabWord
      }
    };
  }

  buildDemoMinimalTurn({ userMessage = '', history = [], role = 'General HR Interviewer', scenarioLabel = 'Mock Job Interview' }) {
    const clean = this.stripDemoContextPrefix(userMessage);
    const turnCount = history.filter(m => m.sender === 'user').length;
    const isTechnical = /tech|engineer|developer|it/i.test(`${role} ${scenarioLabel}`);
    const questions = isTechnical
      ? [
          'Got it. What was the hardest technical bottleneck you solved on that project?',
          'Okay. How did you test edge cases before shipping your changes?',
          'Understood. What would you redesign differently if you started that module today?'
        ]
      : [
          'Got it. Can you share one specific challenge you solved in that situation?',
          'Okay. How did you handle conflicting priorities or tight deadlines there?',
          'Understood. What outcome are you proudest of from that experience?'
        ];

    const reply = questions[turnCount % questions.length];
    const polishedSentence = clean.length > 8
      ? `In that project, ${clean.charAt(0).toLowerCase() + clean.slice(1).replace(/[.!?]*$/, '')} to achieve measurable impact.`
      : 'In my previous project, I streamlined our validation checks to reduce turnaround time.';
    return {
      isDemoSimulated: true,
      reply,
      replyScaffolds: [
        { english: 'In that situation, I...', nativeHint: 'Set brief context' },
        { english: 'As a result, we...', nativeHint: 'Share measurable impact' }
      ],
      feedback: {
        nicelyDone: [
          'Stayed concise and directly addressed the interviewer prompt.'
        ],
        grammarScore: 79,
        correction: 'Prefer active verbs like "I led" or "I resolved" instead of "I was doing".',
        pronunciationTip: 'Slow down slightly on key numbers or outcomes so the interviewer catches them clearly.',
        betterSentence: polishedSentence,
        vocabWord: {
          word: 'Streamline',
          meaning: 'To make a process simpler, faster, and more efficient.',
          nativeMeaning: 'Simplify workflow',
          example: 'We streamlined our onboarding checklist from ten steps to four.'
        }
      }
    };
  }

  buildDemoInterviewTurn({ industry = 'IT', questionNumber = 1, userMessage = '' }) {
    const isFinished = questionNumber >= 4;
    return {
      isDemoSimulated: true,
      acknowledgment: `Thank you — that gives a clear picture of your approach in ${industry}.`,
      tip: 'Structure your answer using Situation, Task, Action, and Result (STAR) and finish with one concrete outcome.',
      nextQuestion: isFinished
        ? null
        : 'What is one problem you identified early and fixed before it affected the customer or team?',
      isFinished
    };
  }

  buildDemoInterviewReport({ industry = 'IT', transcript = [] }) {
    const userTurns = Array.isArray(transcript) ? transcript.length : 1;
    return {
      isDemoSimulated: true,
      readinessScore: Math.min(89, 76 + userTurns * 2),
      strengths: [
        `Clear spoken intent tailored to ${industry} workplace expectations`,
        'Consistent composure across follow-up prompts',
        'Focused answers without excessive hesitation'
      ],
      fixes: [
        'Anchor every story with a 1-sentence measurable result at the end',
        'Replace filler openings like "actually" or "basically" with direct verbs',
        'Slow down slightly on stressed syllables for crisp microphone clarity'
      ],
      verdict: `Portfolio Demo Preview: Solid conversational readiness (${userTurns} turns analyzed). In live mode with Gemini configured, feedback adapts to every word of your transcript.`
    };
  }

  buildDemoPronunciationFeedback({ targetSentence = '', userTranscript = '', phoneticScore = 78 }) {
    const words = String(targetSentence || '').split(/\s+/).filter(w => w.length > 4).slice(0, 2);
    return {
      isDemoSimulated: true,
      estimatedScore: Number.isFinite(Number(phoneticScore)) ? Number(phoneticScore) : 78,
      feedback: userTranscript
        ? `Estimated demo evaluation: solid overall pacing across "${userTranscript}".`
        : 'Estimated demo evaluation: crisp cadence across core stressed words.',
      tips: 'Keep "v" vs "w" distinct (gently touch lower lip to upper teeth for "v", round lips for "w") and stress content words slightly longer than filler words.',
      problemWords: words.length ? words : ['Clarity', 'Rhythm']
    };
  }

  buildDemoDoubtAnswer({ question = '' }) {
    const q = String(question || '').toLowerCase();
    if (q.includes('did') || q.includes('went')) {
      return {
        isDemoSimulated: true,
        directAnswer: 'After "did" or "didn\'t", always use the base (first) form of the verb — so say "didn\'t go", never "didn\'t went".',
        englishExamples: [
          { sentence: "I didn't go to the client meeting yesterday.", meaning: 'Correct: "did" already carries past tense.' },
          { sentence: 'Did you send the updated report this morning?', meaning: 'Use base verb "send", not "sent".' }
        ],
        commonMistake: 'Using two past-tense markers together ("didn\'t went" or "did completed").',
        proTip: 'Rule of thumb: once "did" enters the sentence, let the main verb relax into its base form.'
      };
    }
    return {
      isDemoSimulated: true,
      directAnswer: 'Keep workplace English direct, polite, and specific: replace vague fillers with one clear action verb and timeframe.',
      englishExamples: [
        { sentence: 'Could you share an update on the deployment by 4 PM?', meaning: 'Polite, specific follow-up for work chats or calls.' },
        { sentence: 'Let us discuss the project timeline during our stand-up.', meaning: 'Notice "discuss" takes the object directly without "about".' }
      ],
      commonMistake: 'Adding extra prepositions ("discuss about", "revert back") or double comparatives ("more better").',
      proTip: 'Say your sentence aloud once — if a shorter 1-word verb works cleanly, choose the shorter version.'
    };
  }

  buildDemoWordLookup({ word = 'articulate' }) {
    return {
      isDemoSimulated: true,
      word,
      meaning: `Demo definition: practical workplace vocabulary word meaning clear, confident use of "${word}".`,
      nativeMeaning: 'Clear expression',
      example: `Using "${word}" naturally elevates everyday professional conversations.`
    };
  }

  cleanAndParseJson(text) {
    if (!text) throw new Error('Empty response from AI.');
    let clean = text.trim();
    // Remove markdown code block fences if present
    if (clean.startsWith('```')) {
      clean = clean.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }
    clean = clean.trim();
    try {
      return JSON.parse(clean);
    } catch (err) {
      console.error('Failed to parse AI JSON response:', clean);
      // Attempt to extract the first JSON object inside the text
      const match = clean.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch (e2) {
          // ignore
        }
      }
      throw new Error('AI returned an unexpected format. Please try again.');
    }
  }
}

export const ai = new AiService();
