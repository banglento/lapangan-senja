// Lapangan Senja — tiny WebAudio sound bank. No audio files: every sound is
// synthesised, so the game loads nothing over the network. Created lazily on
// the first key or click, because browsers need a user gesture for sound.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch {
      /* sound is decoration; a failure must never break the game */
    }
  }

  _noise(dur, gain, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = lowpass;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filt).connect(g).connect(this.ctx.destination);
      src.start(t0);
    } catch {
      /* decoration only */
    }
  }

  kick(hard) {
    this._tone(hard ? 130 : 170, 0.09, 'sine', hard ? 0.5 : 0.3, 55);
  }

  pass() {
    this._tone(300, 0.07, 'triangle', 0.18, 190);
  }

  whistle(long) {
    this._tone(2350, long ? 0.9 : 0.28, 'square', 0.07);
    if (long) setTimeout(() => this._tone(2350, 0.5, 'square', 0.07), 950);
  }

  cheer() {
    this._noise(1.4, 0.35, 900);
    this._tone(660, 0.5, 'triangle', 0.12, 990);
  }
}
