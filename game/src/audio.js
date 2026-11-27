// Gobble Dash — every sound is synthesized with WebAudio.
// No audio files ship with the game; the little synth below plays
// gobbles, jumps, pickups, alarms and jingles on the fly.

const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0,
  A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
  G5: 783.99, A5: 880.0,
};

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.alarmTimer = null;
  }

  /** Create the context on the first user gesture (browsers demand it). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, when = 0, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  /** The turkey's signature: two quick descending gobbles. */
  gobble() {
    this.tone(320, 0.09, 'square', 0.16, 0, 190);
    this.tone(280, 0.11, 'square', 0.16, 0.1, 160);
    this.tone(240, 0.08, 'square', 0.12, 0.2, 150);
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.22, 0, 620);
  }

  land() {
    this.noise(0.07, 0.1, 0, 500);
  }

  pickup(golden) {
    if (golden) {
      this.tone(NOTE.E5, 0.09, 'triangle', 0.22);
      this.tone(NOTE.G5, 0.09, 'triangle', 0.22, 0.07);
      this.tone(NOTE.A5, 0.14, 'triangle', 0.22, 0.14);
    } else {
      this.tone(NOTE.C5, 0.08, 'triangle', 0.2);
      this.tone(NOTE.E5, 0.1, 'triangle', 0.2, 0.06);
    }
  }

  hit() {
    this.noise(0.22, 0.3, 0, 900);
    this.tone(140, 0.25, 'sawtooth', 0.22, 0, 55);
  }

  knifeWhistle() {
    this.tone(1400, 0.28, 'sine', 0.07, 0, 500);
  }

  /** A short two-note alarm while the farmer is about to grab the turkey. */
  alarm() {
    this.tone(NOTE.A4, 0.12, 'square', 0.1);
    this.tone(NOTE.E4, 0.12, 'square', 0.1, 0.14);
  }

  spotted() {
    this.tone(NOTE.G4, 0.1, 'square', 0.16);
    this.tone(NOTE.A4, 0.1, 'square', 0.16, 0.09);
    this.tone(NOTE.B4, 0.16, 'square', 0.16, 0.18);
  }

  hideSuccess() {
    this.tone(NOTE.C5, 0.1, 'sine', 0.14);
    this.tone(NOTE.G4, 0.16, 'sine', 0.14, 0.09);
  }

  stageClear() {
    const seq = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5];
    seq.forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.2, i * 0.11));
  }

  win() {
    const seq = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.A5, NOTE.G5, NOTE.C5];
    seq.forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.22, i * 0.13));
    this.tone(NOTE.C5, 0.5, 'sine', 0.14, 0.78);
  }

  lose() {
    const seq = [NOTE.G4, NOTE.E4, NOTE.C4, NOTE.C4];
    seq.forEach((f, i) => this.tone(f, 0.28, 'sawtooth', 0.14, i * 0.24));
  }

  click() {
    this.tone(700, 0.05, 'sine', 0.14);
  }
}
