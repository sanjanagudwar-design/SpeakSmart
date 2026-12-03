/**
 * SpeakSmart - Real-Time Microphone Audio Meter
 * Drives 60fps acoustic physics on the waveform bars and mic halo ring
 * using Web Audio API (AudioContext + AnalyserNode).
 */

class MicAudioMeter {
  constructor() {
    this.stream = null;
    this.ownsStream = false;
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.rafId = null;
    this.active = false;
  }

  async start(onLevel, existingStream = null) {
    this.stop();

    try {
      if (existingStream) {
        this.stream = existingStream;
        this.ownsStream = false;
      } else {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          return false;
        }
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.ownsStream = true;
      }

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
    if (this.stream && this.ownsStream) {
      this.stream.getTracks().forEach(t => t.stop());
    }
    this.stream = null;
    this.ownsStream = false;
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.dataArray = null;
  }
}

export const micMeter = new MicAudioMeter();
