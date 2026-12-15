/**
 * SpeakSmart - Resilient Web Speech, Natural Human Voice & Mic Engine
 * 1. Speech Output: Automatically prioritizes studio-recorded / neural human voices
 *    (Online Natural / Google / Neerja / Aria / Prabhat / Jenny) while avoiding
 *    robotic legacy desktop voices (Ravi, Heera, David, Zira).
 * 2. Primary Mic: Fresh SpeechRecognition instance per turn (fixes InvalidStateError & dropped interim text).
 * 3. Fallback Mic: MediaRecorder audio capture + AnalyserNode when SpeechRecognition is unavailable.
 */

import { ai } from './ai.js';
import { storage } from './storage.js';

export function pcm16Base64ToWavBytes(base64Pcm, mimeType = 'audio/L16;codec=pcm;rate=24000') {
  const rateMatch = /rate=(\d+)/i.exec(String(mimeType || ''));
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const binStr = typeof atob === 'function'
    ? atob(base64Pcm)
    : Buffer.from(base64Pcm, 'base64').toString('binary');
  const pcmLen = binStr.length;
  const wav = new Uint8Array(44 + pcmLen);
  const view = new DataView(wav.buffer);
  const writeStr = (offset, s) => {
    for (let i = 0; i < s.length; i++) wav[offset + i] = s.charCodeAt(i);
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmLen, true);
  for (let i = 0; i < pcmLen; i++) {
    wav[44 + i] = binStr.charCodeAt(i);
  }
  return wav;
}

class SpeechEngine {
  constructor() {
    const hasWin = typeof window !== 'undefined';
    const hasNav = typeof navigator !== 'undefined';
    this.SpeechRecognitionClass = hasWin ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
    this.hasRecognition = !!this.SpeechRecognitionClass;
    this.hasMediaRecorder = !!(hasWin && hasNav && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
    this.hasSynthesis = hasWin && 'speechSynthesis' in window;

    this.recognition = null;
    this.mediaRecorder = null;
    this.mediaStream = null;
    this.audioChunks = [];
    this.activeMode = null; // 'speech' | 'recorder' | null

    this.isListening = false;
    this.voices = [];
    this.preferredVoiceURI = '';
    this.currentUtterance = null;
    this.currentAudio = null;
    this.ttsCache = new Map();
    this._speakSeq = 0;
    this.isMuted = false;

    if (this.hasSynthesis) {
      this.loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    if (!this.hasSynthesis) return;
    this.voices = window.speechSynthesis.getVoices();
  }

  waitForVoices(timeoutMs = 350) {
    if (!this.hasSynthesis) return Promise.resolve([]);
    this.loadVoices();
    if (this.voices.length > 0) return Promise.resolve(this.voices);
    return new Promise((resolve) => {
      const started = Date.now();
      const poll = setInterval(() => {
        this.loadVoices();
        if (this.voices.length > 0 || Date.now() - started >= timeoutMs) {
          clearInterval(poll);
          resolve(this.voices);
        }
      }, 50);
    });
  }

  isSupported() {
    return (this.hasRecognition || this.hasMediaRecorder) && this.hasSynthesis;
  }

  isSpeechApiAvailable() {
    return this.hasRecognition;
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (muted) {
      this.stopSpeaking();
    }
  }

  // --- Unified Mic Listening (SpeechRecognition with seamless MediaRecorder fallback) ---

  startListening({
    lang = 'en-IN',
    preferRecorder = false,
    onStart,
    onInterim,
    onResult,
    onRecordedAudio,
    onError,
    onEnd
  }) {
    this.stopListening(true);

    if (this.hasSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      onError?.({
        error: 'insecure_context',
        message: 'Microphone requires HTTPS or http://localhost:3000. Please open SpeakSmart using localhost or the HTTPS site link.'
      });
      return;
    }

    if (!this.hasRecognition && !this.hasMediaRecorder) {
      onError?.({
        error: 'unsupported',
        message: 'Microphone input is not supported in this browser. Please type your message below or open in Google Chrome / Edge.'
      });
      return;
    }

    if (preferRecorder || !this.hasRecognition) {
      this._startMediaRecorder({ onStart, onInterim, onRecordedAudio, onError, onEnd });
      return;
    }

    this._startWebSpeech({
      lang,
      onStart,
      onInterim,
      onResult,
      onRecordedAudio,
      onError,
      onEnd
    });
  }

  _startWebSpeech({ lang, onStart, onInterim, onResult, onRecordedAudio, onError, onEnd }) {
    const rec = new this.SpeechRecognitionClass();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    this.recognition = rec;
    this.activeMode = 'speech';

    let finalTranscript = '';
    let lastInterim = '';
    let didEmitResult = false;
    let hadError = false;
    let fellBackToRecorder = false;

    rec.onstart = () => {
      this.isListening = true;
      onStart?.('speech');
    };

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalTranscript += item[0].transcript + ' ';
        } else {
          interim += item[0].transcript;
        }
      }

      const trimmedFinal = finalTranscript.trim();
      const trimmedInterim = interim.trim();
      if (trimmedInterim) {
        lastInterim = trimmedInterim;
        onInterim?.(trimmedInterim);
      }

      if (trimmedFinal && !didEmitResult) {
        didEmitResult = true;
        onResult?.(trimmedFinal);
      }
    };

    rec.onerror = (event) => {
      this.isListening = false;

      // In embedded browsers / Brave / certain networks, SpeechRecognition fails with 'network' or 'service-not-allowed'.
      // Automatically fall back to MediaRecorder if available!
      if ((event.error === 'network' || event.error === 'service-not-allowed') && this.hasMediaRecorder && onRecordedAudio) {
        fellBackToRecorder = true;
        this.recognition = null;
        this._startMediaRecorder({ onStart, onInterim, onRecordedAudio, onError, onEnd });
        return;
      }

      hadError = true;
      let msg = `Microphone error (${event.error}).`;
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        msg = 'Microphone permission was denied in this browser tab. If you are inside an IDE/preview pane, open http://localhost:3000 or https://sanjanagudwar-design.github.io/SpeakSmart/ directly in Google Chrome or Microsoft Edge, then click the site-settings icon left of the URL bar and set Microphone to Allow.';
      } else if (event.error === 'no-speech') {
        msg = 'No speech was heard. Hold the mic slightly closer and speak clearly, or type below.';
      } else if (event.error === 'audio-capture') {
        msg = 'No working microphone was detected. Check that your mic is plugged in and not blocked by Windows privacy settings.';
      } else if (event.error === 'aborted') {
        // Ignore silent user-initiated abort
        return;
      }

      onError?.({ error: event.error, message: msg });
    };

    rec.onend = () => {
      if (fellBackToRecorder) return;
      this.isListening = false;
      this.recognition = null;
      this.activeMode = null;

      // Capture trailing interim words if user clicked Stop before Chrome finalized the phrase
      if (!hadError && !didEmitResult) {
        const recovered = (finalTranscript || lastInterim || '').trim();
        if (recovered) {
          didEmitResult = true;
          onResult?.(recovered);
        }
      }

      onEnd?.();
    };

    try {
      rec.start();
    } catch (e) {
      this.isListening = false;
      this.recognition = null;
      this.activeMode = null;
      onError?.({ error: 'start_failed', message: e.message || 'Could not start speech recognition.' });
    }
  }

  async _startMediaRecorder({ onStart, onInterim, onRecordedAudio, onError, onEnd }) {
    if (!this.hasMediaRecorder) {
      onError?.({ error: 'unsupported', message: 'Audio recording is not supported in this browser.' });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;
      this.audioChunks = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      this.mediaRecorder = recorder;
      this.activeMode = 'recorder';
      this.isListening = true;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.audioChunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        this.isListening = false;
        this._cleanupStream();
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.audioChunks, { type });
        this.audioChunks = [];
        this.mediaRecorder = null;
        this.activeMode = null;

        if (blob.size > 300) {
          const url = URL.createObjectURL(blob);
          onRecordedAudio?.(blob, type, url);
        } else {
          onError?.({ error: 'no-speech', message: 'Recording was too short. Tap the mic, speak for 1-2 seconds, then tap Stop.' });
        }
        onEnd?.();
      };

      recorder.onerror = () => {
        this.isListening = false;
        this._cleanupStream();
        this.mediaRecorder = null;
        this.activeMode = null;
        onError?.({ error: 'recorder_error', message: 'Could not record audio from microphone.' });
        onEnd?.();
      };

      recorder.start();
      onStart?.('recorder');
      onInterim?.('Recording audio... tap Stop when finished');
    } catch (err) {
      this.isListening = false;
      this._cleanupStream();
      this.activeMode = null;
      let msg = 'Could not access microphone.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Microphone permission was denied in this browser tab. Open SpeakSmart directly in Google Chrome or Microsoft Edge (not an embedded preview tab) and click Allow on the microphone prompt.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No microphone device found on this computer.';
      }
      onError?.({ error: err.name || 'mic_error', message: msg });
    }
  }

  _cleanupStream() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
  }

  stopListening(abort = false) {
    if (this.activeMode === 'recorder' && this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        if (abort) {
          this.mediaRecorder.onstop = null;
          this.mediaRecorder.stop();
          this._cleanupStream();
          this.mediaRecorder = null;
        } else {
          this.mediaRecorder.stop();
        }
      } catch (e) { /* ignore */ }
      this.isListening = false;
      if (abort) this.activeMode = null;
      return;
    }

    if (this.recognition) {
      try {
        if (abort) {
          this.recognition.onend = null;
          this.recognition.onerror = null;
          this.recognition.abort();
          this.recognition = null;
          this.activeMode = null;
        } else {
          this.recognition.stop();
        }
      } catch (e) {
        console.warn('Error stopping recognition', e);
      }
      this.isListening = false;
    }
  }

  // --- Speech Synthesis (Gemini Native Human Audio + Async Neural Browser Fallback) ---

  isHumanVoice(voice) {
    if (!voice) return false;
    return this.scoreNaturalVoice(voice) >= 35;
  }

  _stopPlaybackOnly() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) { /* ignore */ }
      this.currentAudio = null;
    }
    if (this.hasSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  _speakBrowser(cleanText, { lang = 'en-IN', rate = 0.94, pitch = 1.02, onStart, onEnd, onError } = {}) {
    if (!this.hasSynthesis) {
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;

    const voice = this.getBestVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || lang;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = (err) => onError?.(err);

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  async speak(text, { lang = 'en-IN', rate = 0.94, pitch = 1.02, onStart, onEnd, onError } = {}) {
    if (this.isMuted || !text) {
      onEnd?.();
      return;
    }

    const seq = ++this._speakSeq;
    this._stopPlaybackOnly();

    const cleanText = text
      .replace(/[*_#`~[\]]/g, '')
      .replace(/\n+/g, ' ')
      .trim();

    if (!cleanText) {
      onEnd?.();
      return;
    }

    const settings = storage.get().settings || {};
    const canTryGeminiAudio =
      lang.toLowerCase().startsWith('en') &&
      !settings.offlineMode &&
      (Boolean(settings.localApiKey) || ai.serverReady === true) &&
      typeof Audio !== 'undefined' &&
      typeof Blob !== 'undefined';

    if (canTryGeminiAudio) {
      try {
        const voicePreset = settings.humanVoicePreset || 'Aoede';
        const cacheKey = `${voicePreset}::${cleanText}`;
        let wavUrl = this.ttsCache.get(cacheKey);
        if (!wavUrl) {
          const inline = await ai.synthesizeHumanSpeech(cleanText, voicePreset);
          if (seq !== this._speakSeq || this.isMuted) return;
          if (inline?.data) {
            const wavBytes = pcm16Base64ToWavBytes(inline.data, inline.mimeType);
            wavUrl = URL.createObjectURL(new Blob([wavBytes], { type: 'audio/wav' }));
            if (this.ttsCache.size >= 25) {
              const oldestKey = this.ttsCache.keys().next().value;
              const oldestVal = this.ttsCache.get(oldestKey);
              if (typeof oldestVal === 'string' && oldestVal.startsWith('blob:')) {
                URL.revokeObjectURL(oldestVal);
              }
              this.ttsCache.delete(oldestKey);
            }
            this.ttsCache.set(cacheKey, wavUrl);
          }
        }

        if (wavUrl && seq === this._speakSeq && !this.isMuted) {
          const audio = new Audio(wavUrl);
          audio.playbackRate = rate <= 0.85 ? 0.86 : (rate >= 1.1 ? 1.08 : 1.0);
          this.currentAudio = audio;
          let settled = false;
          audio.onplay = () => onStart?.();
          audio.onended = () => {
            if (settled) return;
            settled = true;
            if (this.currentAudio === audio) this.currentAudio = null;
            onEnd?.();
          };
          audio.onerror = () => {
            if (settled) return;
            settled = true;
            if (this.currentAudio === audio) this.currentAudio = null;
            this._speakBrowser(cleanText, { lang, rate, pitch, onStart, onEnd, onError });
          };
          await audio.play();
          return;
        }
      } catch (e) {
        if (seq !== this._speakSeq || this.isMuted) return;
      }
    }

    await this.waitForVoices(350);
    if (seq !== this._speakSeq || this.isMuted) return;
    this._speakBrowser(cleanText, { lang, rate, pitch, onStart, onEnd, onError });
  }

  stopSpeaking() {
    this._speakSeq++;
    this._stopPlaybackOnly();
  }

  setPreferredVoiceURI(uri) {
    this.preferredVoiceURI = uri || '';
  }

  scoreNaturalVoice(v, cleanTarget = 'en-in') {
    const name = v.name || '';
    const lang = (v.lang || '').toLowerCase();
    let score = 0;

    // Strongly prefer real neural / human-recorded voices over old robotic SAPI voices
    if (/online \(natural\)|neural|wavenet|studio/i.test(name)) score += 60;
    if (/natural|google|neerja|prabhat|aria|jenny|guy|sonia|ryan|samantha|ava|karen|daniel/i.test(name)) score += 45;
    if (/desktop|ravi|heera|david|zira|mark|hazel|george desktop|susan|espeak/i.test(name)) score -= 50;

    if (lang === cleanTarget) score += 16;
    else if (lang.startsWith('en-in')) score += 14;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-us')) score += 10;

    if (v.localService === false) score += 8; // cloud neural voices sound far more human
    return score;
  }

  getEnglishVoices() {
    if (!this.voices.length) this.loadVoices();
    const enVoices = this.voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    return enVoices.sort((a, b) => this.scoreNaturalVoice(b, 'en-in') - this.scoreNaturalVoice(a, 'en-in'));
  }

  getBestVoice(targetLang) {
    if (!this.voices.length) {
      this.loadVoices();
    }
    const cleanTarget = targetLang.toLowerCase();
    const targetPrefix = cleanTarget.split('-')[0];

    if (cleanTarget.startsWith('en') && this.preferredVoiceURI) {
      const preferred = this.voices.find(v => v.voiceURI === this.preferredVoiceURI);
      if (preferred) return preferred;
    }

    if (cleanTarget.startsWith('en')) {
      const ranked = this.getEnglishVoices();
      if (ranked.length) return ranked[0];
    }

    let match = this.voices.find(v => (v.lang || '').toLowerCase() === cleanTarget);
    if (match) return match;

    match = this.voices.find(v => (v.lang || '').toLowerCase().startsWith(targetPrefix));
    if (match) return match;

    return this.voices[0] || null;
  }
}

export const speech = new SpeechEngine();
