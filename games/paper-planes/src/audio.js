// All sound is synthesised with Web Audio: no audio files.
export class Sound {
  constructor() { this.ctx = null; this.master = null; this.windGain = null; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(ctx.destination);
    // shared noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 3; }
    // ambience: surf (slow swells) + wind bed
    const surf = this.loopNoise(380, 0.6);
    const surfGain = ctx.createGain(); surfGain.gain.value = 0.0; surf.connect(surfGain).connect(this.master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(surfGain.gain); lfo.start();
    surfGain.gain.setValueAtTime(0.08, ctx.currentTime);
    const wind = this.loopNoise(900, 0.4);
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.03; wind.connect(this.windGain).connect(this.master);
    this.gullTimer = 4;
  }

  loopNoise(freq, q) {
    const src = this.ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q;
    src.connect(f); src.start();
    return f;
  }

  setWind(strength) {
    if (!this.ctx) return;
    this.windGain.gain.setTargetAtTime(0.02 + strength * 0.012, this.ctx.currentTime, 0.8);
  }

  pan(x) {
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) { p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(this.master); return p; }
    return this.master;
  }

  whoosh(power = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1800 + power * 1500, t + 0.18); f.frequency.exponentialRampToValueAtTime(500, t + 0.5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * power + 0.1, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    src.connect(f).connect(g).connect(this.master); src.start(t, Math.random()); src.stop(t + 0.6);
  }

  rustle() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (let k = 0; k < 4; k++) { g.gain.exponentialRampToValueAtTime(0.12, t + k * 0.04 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.04 + 0.035); }
    src.connect(f).connect(g).connect(this.master); src.start(t, Math.random()); src.stop(t + 0.25);
  }

  // Bright bell arpeggio; climbs with the combo.
  chime(combo = 1, gold = false, panX = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime, out = this.pan(panX);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const root = 523.25 * Math.pow(2, Math.min(combo - 1, 6) * 2 / 12);
    const notes = gold ? [0, 4, 7, 9] : [0, 4, 7];
    notes.forEach((n, i) => {
      const fr = root * Math.pow(2, scale[n % scale.length] / 12);
      for (const [mult, amp] of [[1, 0.22], [2.01, 0.06], [3.98, 0.03]]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr * mult;
        const g = ctx.createGain(); const st = t + i * 0.07;
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(amp, st + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, st + (gold ? 1.6 : 1.1));
        o.connect(g).connect(out); o.start(st); o.stop(st + 1.7);
      }
    });
  }

  thud(water = false, panX = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime, out = this.pan(panX);
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = water ? 'bandpass' : 'lowpass'; f.frequency.value = water ? 1200 : 500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(water ? 0.25 : 0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (water ? 0.6 : 0.25));
    src.connect(f).connect(g).connect(out); src.start(t, Math.random()); src.stop(t + 0.7);
  }

  fanfare() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.4]].forEach(([fr, dl]) => {
      for (const type of ['triangle', 'sine']) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = fr * (type === 'sine' ? 2 : 1);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + dl); g.gain.exponentialRampToValueAtTime(type === 'sine' ? 0.05 : 0.16, t + dl + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dl + 0.9);
        o.connect(g).connect(this.master); o.start(t + dl); o.stop(t + dl + 1);
      }
    });
  }

  gull() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime, out = this.pan(Math.random() * 2 - 1);
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
      const st = t + k * 0.28;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(1300, st); o.frequency.exponentialRampToValueAtTime(2100, st + 0.06); o.frequency.exponentialRampToValueAtTime(900, st + 0.22);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 3;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.025, st + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.24);
      o.connect(f).connect(g).connect(out); o.start(st); o.stop(st + 0.26);
    }
  }

  update(dt) {
    if (!this.ctx) return;
    this.gullTimer -= dt;
    if (this.gullTimer < 0) { this.gullTimer = 7 + Math.random() * 12; this.gull(); }
  }
}
