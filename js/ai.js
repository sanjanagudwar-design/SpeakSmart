/**
 * SpeakSmart - AI Gateway Module (Google Gemini)
 * Communicates with the Netlify serverless function.
 * Enforces structured feedback: One correction, one pronunciation tip,
 * one better sentence, and one vocabulary word saved.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';

class AiService {
  constructor() {
    this.endpoint = APP_CONFIG.apiEndpoint;
  }

  async checkHealth() {
    const hasLocalKey = Boolean(storage.get().settings.localApiKey);
    try {
      const res = await fetch(this.endpoint, { method: 'GET' });
      if (!res.ok) {
        return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', model: null };
      }
      const data = await res.json();
      const ready = Boolean(data.hasServerKey || hasLocalKey);
      return {
        ready,
        source: data.hasServerKey ? 'server' : (hasLocalKey ? 'local' : 'none'),
        model: data.model || null
      };
    } catch (e) {
      return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', model: null };
    }
  }

  async callGemini({ contents, systemInstruction, temperature = 0.7, responseMimeType = 'application/json' }) {
    const localKey = storage.get().settings.localApiKey;
    const headers = {
      'Content-Type': 'application/json'
    };

    if (localKey) {
      headers['x-gemini-api-key'] = localKey;
    }

    const generationConfig = {
      temperature,
      maxOutputTokens: 2048
    };
    if (responseMimeType) {
      generationConfig.responseMimeType = responseMimeType;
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
      throw new Error('AI service network connection failed. Please check your internet connection.');
    }

    if (!response.ok) {
      let errMsg = 'AI is unavailable, try again.';
      try {
        const errJson = await response.json();
        if (errJson.code === 'MISSING_API_KEY') {
          errMsg = 'AI Key not configured on server. Add GEMINI_API_KEY in Netlify or a temporary key in Journey > Settings.';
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

  /**
   * Transcribes recorded mic audio via Gemini multimodal input (fallback when Web Speech API is unavailable).
   */
  async transcribeAudio(audioBlob, mimeType = 'audio/webm', languageHint = 'English (India)') {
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
