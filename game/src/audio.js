// Synthesized WebAudio: soft plucks for moves, thuds for hits, a small
// chime arpeggio for victory. No audio files, nothing loaded.

export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  tone(freq, dur = 0.14, type = "sine", gain = 0.12, when = 0, slide = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  select() { this.tone(660, 0.08, "triangle", 0.07); }
  move() { this.tone(392, 0.10, "triangle", 0.07, 0, 120); }
  hit() { this.tone(160, 0.16, "square", 0.10, 0, -70); this.tone(880, 0.07, "triangle", 0.05); }
  crit() { this.tone(1180, 0.18, "triangle", 0.12); this.tone(1760, 0.22, "sine", 0.10, 0.07); }
  miss() { this.tone(520, 0.12, "sine", 0.06, 0, -260); }
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, "sine", 0.08, i * 0.07)); }
  ability() { [440, 660, 990].forEach((f, i) => this.tone(f, 0.14, "triangle", 0.09, i * 0.06)); }
  death() { this.tone(300, 0.35, "triangle", 0.10, 0, -210); }
  turn() { this.tone(494, 0.10, "triangle", 0.07); this.tone(740, 0.12, "triangle", 0.07, 0.09); }
  victory() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.11, i * 0.13)); }
  defeat() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.32, "triangle", 0.10, i * 0.16)); }
}
