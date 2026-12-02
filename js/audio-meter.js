/**
 * SpeakSmart - Real-Time Microphone Audio Meter
 * Drives 60fps acoustic physics on the waveform bars and mic halo ring
 * using Web Audio API (AudioContext + AnalyserNode).
 */

class MicAudioMeter {
  constructor() {
    this.stream = null;
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.rafId = null;
    this.active = false;
  }

  async start(onLevel) {
    this.stop();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.72;
      source.connect(this.analyser);

      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.active = true;

      const tick = () => {
        if (!this.active || !this.analyser) return;
        this.analyser.getByteFrequencyData(this.dataArray);

        // Compute normalized RMS + 5 band levels for smooth 5-bar waveform
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
          sum += this.dataArray[i];
        }
        const avg = sum / Math.max(1, this.dataArray.length);
        const normalized = Math.min(1, avg / 95);

        const bands = [0, 1, 2, 3, 4].map(idx => {
          const val = this.dataArray[idx * 2 + 1] || avg;
          return Math.min(1, Math.max(0.12, val / 115));
        });

        onLevel?.(normalized, bands);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
      return true;
    } catch (e) {
      // Fail silently so SpeechRecognition can still operate or report permission cleanly
      this.stop();
      return false;
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.dataArray = null;
  }
}

export const micMeter = new MicAudioMeter();
