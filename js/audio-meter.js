/**
 * SpeakSmart - Real-Time Microphone Audio Meter & Optional Self-Replay Capture
 * Drives 60fps acoustic physics on the waveform bars and mic halo ring
 * using Web Audio API (AudioContext + AnalyserNode), and safely records a
 * replayable clip on the same stream when supported so learners can hear themselves.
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
    this.recorder = null;
    this.chunks = [];
    this.lastAudioUrl = null;
  }

  async start(onLevel, existingStream = null, recordReplay = true) {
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

      // Optionally record a self-replay clip on the exact same stream (zero extra hardware lock)
      if (recordReplay && this.ownsStream && window.MediaRecorder) {
        try {
          const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
          const rec = mimeType ? new MediaRecorder(this.stream, { mimeType }) : new MediaRecorder(this.stream);
          this.chunks = [];
          this.recorder = rec;
          rec.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) this.chunks.push(e.data);
          };
          rec.start();
        } catch (e) {
          this.recorder = null;
        }
      }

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

  /**
   * Stops metering and resolves with an Object URL of the user's spoken clip (or null).
   */
  stopAndGetAudioUrl() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    return new Promise((resolve) => {
      const rec = this.recorder;
      this.recorder = null;

      const finishCleanup = (url = null) => {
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
        this.chunks = [];
        resolve(url);
      };

      if (rec && rec.state !== 'inactive') {
        rec.onstop = () => {
          const type = rec.mimeType || 'audio/webm';
          const blob = new Blob(this.chunks, { type });
          if (blob.size > 400) {
            const url = URL.createObjectURL(blob);
            this.lastAudioUrl = url;
            finishCleanup(url);
          } else {
            finishCleanup(null);
          }
        };
        try {
          rec.stop();
        } catch (e) {
          finishCleanup(null);
        }
      } else {
        finishCleanup(null);
      }
    });
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.onstop = null;
        this.recorder.stop();
      } catch (e) { /* ignore */ }
    }
    this.recorder = null;
    this.chunks = [];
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
