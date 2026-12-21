// Optional WebAudio: engine hum, ring chime, cargo thud, thunder. Starts on first input.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  unlock() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 62; gain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
      osc.connect(filter).connect(gain).connect(this.ctx.destination); osc.start();
      this.engine = { osc, gain };
    } catch { this.ctx = null; }
  }
  setEngine(speed01) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(52 + speed01 * 58, t, 0.12);
    this.engine.gain.gain.setTargetAtTime(this.muted ? 0 : 0.018 + speed01 * 0.02, t, 0.12);
  }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.12, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  chime(combo = 1) { this.tone(660 + combo * 60, 0.22, 'sine', 0.14); this.tone(990 + combo * 60, 0.3, 'triangle', 0.09); }
  thud() { this.tone(88, 0.28, 'sine', 0.22, -45); }
  alarm() { this.tone(1180, 0.14, 'square', 0.05); }
  thunder() {
    if (!this.ctx || this.muted) return;
    const len = this.ctx.sampleRate * 0.9, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2 * (1 - i / len); }
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0.5;
    src.connect(f).connect(g).connect(this.ctx.destination); src.start();
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
