/**
 * SpeakSmart - Resilient Web Speech, ElevenLabs Human Voice & Mic Engine
 * 1. Speech Output: ElevenLabs Flash v2.5 natural human voice (when configured via server or Settings)
 *    with in-memory clip cache and seamless fallback to top-ranked neural browser voices.
 * 2. Primary Mic: Fresh SpeechRecognition instance per turn (fixes InvalidStateError & dropped interim text).
 * 3. Fallback Mic: MediaRecorder audio capture + AnalyserNode when SpeechRecognition is unavailable.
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
    this.isMuted = false;

    this.ttsServerReady = null;
    this.ttsDefaultVoiceId = 'EXAVITQu4vr4xnSDxMaL';
    this.ttsCache = new Map();
    this._speakSeq = 0;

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

  isSupported() {
    return (this.hasRecognition || this.hasMediaRecorder) && (this.hasSynthesis || this.isElevenLabsActive());
  }

  isSpeechApiAvailable() {
    return this.hasRecognition;
  }

  async checkTtsHealth() {
    const settings = storage.get().settings || {};
    const hasLocalKey = Boolean(settings.localElevenLabsKey);
    if (isStaticHosting()) {
      this.ttsServerReady = false;
      return {
        ready: hasLocalKey,
        source: hasLocalKey ? 'local' : 'none',
        defaultVoiceId: this.ttsDefaultVoiceId
      };
    }
    try {
      const res = await fetch(APP_CONFIG.ttsEndpoint || '/api/tts', { method: 'GET' });
      if (!res.ok) {
        this.ttsServerReady = false;
        return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', defaultVoiceId: this.ttsDefaultVoiceId };
      }
      const data = await res.json();
      this.ttsServerReady = Boolean(data.hasServerKey);
      if (data.defaultVoiceId) this.ttsDefaultVoiceId = data.defaultVoiceId;
      return {
        ready: Boolean(data.hasServerKey || hasLocalKey),
        source: data.hasServerKey ? 'server' : (hasLocalKey ? 'local' : 'none'),
        defaultVoiceId: this.ttsDefaultVoiceId
      };
    } catch (e) {
      this.ttsServerReady = false;
      return { ready: hasLocalKey, source: hasLocalKey ? 'local' : 'none', defaultVoiceId: this.ttsDefaultVoiceId };
    }
  }

  isElevenLabsActive() {
    const settings = storage.get().settings || {};
    if (settings.voiceProvider === 'browser') return false;
    return Boolean(settings.localElevenLabsKey || this.ttsServerReady === true);
  }

  getActivePersonaLabel() {
    const settings = storage.get().settings || {};
    if (!this.isElevenLabsActive()) {
      return 'Browser Neural Voice';
    }
    const vid = settings.elevenLabsVoiceId || this.ttsDefaultVoiceId;
    const match = (APP_CONFIG.elevenLabsVoices || []).find(v => v.id === vid);
    return match ? `${match.name} (11Labs Human)` : 'ElevenLabs Human Voice';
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
        msg = 'Microphone permission was denied. Click the lock/site-settings icon in your browser address bar to allow Microphone.';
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
        msg = 'Microphone permission was denied. Allow Microphone in your browser settings and try again.';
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

  // --- Speech Synthesis (ElevenLabs Human Voice + Natural Browser Neural Fallback) ---

  async fetchElevenLabsAudioUrl(cleanText, voiceIdOverride = '') {
    const settings = storage.get().settings || {};
    const voiceId = voiceIdOverride || settings.elevenLabsVoiceId || this.ttsDefaultVoiceId;
    const cacheKey = `${voiceId}::${cleanText}`;
    if (this.ttsCache.has(cacheKey)) {
      return this.ttsCache.get(cacheKey);
    }

    const localKey = (settings.localElevenLabsKey || '').trim();
    let audioUrl = '';

    if (isStaticHosting() || (localKey && this.ttsServerReady !== true)) {
      if (!localKey) {
        throw new Error('Missing ElevenLabs key on static host');
      }
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': localKey
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_flash_v2_5',
          voice_settings: {
            stability: 0.48,
            similarity_boost: 0.78,
            style: 0.32,
            use_speaker_boost: true
          }
        })
      });
      if (!res.ok) {
        throw new Error(`ElevenLabs HTTP ${res.status}`);
      }
      const blob = await res.blob();
      audioUrl = URL.createObjectURL(blob);
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (localKey) headers['x-elevenlabs-api-key'] = localKey;
      const res = await fetch(APP_CONFIG.ttsEndpoint || '/api/tts', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: cleanText,
          voiceId
        })
      });
      if (!res.ok) {
        throw new Error(`TTS proxy HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data?.audioBase64) {
        throw new Error('Empty audio returned by TTS');
      }
      audioUrl = `data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}`;
    }

    if (this.ttsCache.size >= 30) {
      const oldestKey = this.ttsCache.keys().next().value;
      const oldestVal = this.ttsCache.get(oldestKey);
      if (typeof oldestVal === 'string' && oldestVal.startsWith('blob:')) {
        URL.revokeObjectURL(oldestVal);
      }
      this.ttsCache.delete(oldestKey);
    }
    this.ttsCache.set(cacheKey, audioUrl);
    return audioUrl;
  }

  _speakBrowser(cleanText, { lang = 'en-IN', rate = 0.94, pitch = 1.0, onStart, onEnd, onError } = {}) {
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
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = (err) => onError?.(err);

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  async speak(text, { lang = 'en-IN', rate = 0.94, pitch = 1.0, voiceId = '', forceBrowser = false, onStart, onEnd, onError } = {}) {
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

    const shouldTryElevenLabs = !forceBrowser && lang.toLowerCase().startsWith('en') && this.isElevenLabsActive();
    if (shouldTryElevenLabs && typeof Audio !== 'undefined') {
      try {
        const audioUrl = await this.fetchElevenLabsAudioUrl(cleanText, voiceId);
        if (seq !== this._speakSeq || this.isMuted) return;

        const audio = new Audio(audioUrl);
        audio.playbackRate = rate <= 0.85 ? 0.85 : (rate >= 1.1 ? 1.08 : 1.0);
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
      } catch (err) {
        console.warn('ElevenLabs playback fell back to browser neural voice:', err.message);
        if (seq !== this._speakSeq || this.isMuted) return;
      }
    }

    this._speakBrowser(cleanText, { lang, rate, pitch, onStart, onEnd, onError });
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
    if (lang === cleanTarget) score += 20;
    else if (lang.startsWith('en-in')) score += 16;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-us')) score += 8;
    if (/online \(natural\)|neural/i.test(name)) score += 30;
    if (/natural|google|neerja|prabhat|aria|jenny|guy|sonia|ryan|samantha|ava/i.test(name)) score += 18;
    if (/david|zira|mark|espeak/i.test(name)) score -= 8;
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
