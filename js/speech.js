/**
 * SpeakSmart - Web Speech Engine
 * Wraps SpeechRecognition and SpeechSynthesis with Indian accent optimization,
 * graceful fallback for unsupported browsers, and permission error handling.
 */

class SpeechEngine {
  constructor() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.hasRecognition = !!SpeechRecognition;
    this.hasSynthesis = 'speechSynthesis' in window;
    this.recognition = this.hasRecognition ? new SpeechRecognition() : null;
    this.isListening = false;
    this.voices = [];
    this.currentUtterance = null;
    this.isMuted = false;

    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
    }

    if (this.hasSynthesis) {
      this.loadVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    this.voices = window.speechSynthesis.getVoices();
  }

  isSupported() {
    return this.hasRecognition && this.hasSynthesis;
  }

  isChromeOrEdge() {
    const ua = navigator.userAgent;
    const isChrome = /Chrome/.test(ua) && !/Chromium|Edg/.test(ua);
    const isEdge = /Edg/.test(ua);
    return isChrome || isEdge;
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (muted && this.hasSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  // --- Speech Recognition ---

  startListening({ lang = 'en-IN', onStart, onInterim, onResult, onError, onEnd }) {
    if (!this.hasRecognition) {
      onError?.({ error: 'unsupported', message: 'Speech recognition is not supported in this browser.' });
      return;
    }

    if (this.isListening) {
      this.stopListening();
    }

    // Stop speaking while listening
    if (this.hasSynthesis) {
      window.speechSynthesis.cancel();
    }

    this.recognition.lang = lang;

    this.recognition.onstart = () => {
      this.isListening = true;
      onStart?.();
    };

    let finalTranscript = '';

    this.recognition.onresult = (event) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalTranscript += item[0].transcript;
        } else {
          interimTranscript += item[0].transcript;
        }
      }
      if (interimTranscript) {
        onInterim?.(interimTranscript);
      }
      if (finalTranscript) {
        onResult?.(finalTranscript);
      }
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      let userFriendlyMsg = 'Speech recognition error.';
      if (event.error === 'not-allowed') {
        userFriendlyMsg = 'Microphone access was denied. Please allow microphone permissions in your browser.';
      } else if (event.error === 'no-speech') {
        userFriendlyMsg = 'No speech detected. Please speak into the mic and try again.';
      } else if (event.error === 'network') {
        userFriendlyMsg = 'Network error during voice recognition.';
      }
      onError?.({ error: event.error, message: userFriendlyMsg });
    };

    this.recognition.onend = () => {
      this.isListening = false;
      onEnd?.();
    };

    try {
      this.recognition.start();
    } catch (e) {
      this.isListening = false;
      onError?.({ error: 'start_failed', message: e.message });
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Error stopping recognition', e);
      }
      this.isListening = false;
    }
  }

  // --- Speech Synthesis ---

  speak(text, { lang = 'en-IN', rate = 0.95, pitch = 1.0, onStart, onEnd, onError } = {}) {
    if (!this.hasSynthesis || this.isMuted || !text) {
      onEnd?.();
      return;
    }

    window.speechSynthesis.cancel();

    // Clean text of markdown artifacts for voice
    const cleanText = text
      .replace(/[*_#`~[\]]/g, '')
      .replace(/\n+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;

    // Pick best available voice for language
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

  stopSpeaking() {
    if (this.hasSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  getBestVoice(targetLang) {
    if (!this.voices.length) {
      this.loadVoices();
    }
    const cleanTarget = targetLang.toLowerCase();
    const targetPrefix = cleanTarget.split('-')[0];

    // Priority 1: Exact match with Indian English or target language (e.g. en-IN, hi-IN)
    let match = this.voices.find(v => v.lang.toLowerCase() === cleanTarget);
    if (match) return match;

    // Priority 2: Target prefix match (e.g., hi, mr, en)
    match = this.voices.find(v => v.lang.toLowerCase().startsWith(targetPrefix));
    if (match) return match;

    // Priority 3: Natural / Google English voices
    if (cleanTarget.startsWith('en')) {
      match = this.voices.find(v => v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('India'));
      if (match) return match;
    }

    return this.voices[0] || null;
  }
}

export const speech = new SpeechEngine();
