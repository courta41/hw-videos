// All sound is synthesised with Web Audio: no audio files.
export class Sound {
  constructor() { this.ctx = null; this.master = null; this.creakGain = null; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 3; }
    // ambience: a soft wind bed that swells slowly
    const wind = this.loopNoise(600, 0.5);
    const wg = ctx.createGain(); wg.gain.value = 0.035; wind.connect(wg).connect(this.master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.02; lfo.connect(lg).connect(wg.gain); lfo.start();
    // bow creak while drawing: filtered noise with gain we control
    const cr = this.loopNoise(260, 6);
    this.creakGain = ctx.createGain(); this.creakGain.gain.value = 0; cr.connect(this.creakGain).connect(this.master);
    this.birdTimer = 5;
  }

  loopNoise(freq, q) {
    const src = this.ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    src.connect(f); src.start();
    return f;
  }

  pan(x) {
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) { p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(this.master); return p; }
    return this.master;
  }

  env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  noiseHit({ type = 'lowpass', freq = 800, q = 1, peak = 0.3, attack = 0.005, decay = 0.2, out, sweepTo = 0 }) {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + attack + decay);
    const g = ctx.createGain(); this.env(g, t, peak, attack, decay);
    src.connect(f).connect(g).connect(out || this.master); src.start(t, Math.random()); src.stop(t + attack + decay + 0.05);
  }

  tone(freq, { type = 'sine', peak = 0.2, attack = 0.005, decay = 0.3, delay = 0, out, slideTo = 0 }) {
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + attack + decay);
    const g = ctx.createGain(); this.env(g, t, peak, attack, decay);
    o.connect(g).connect(out || this.master); o.start(t); o.stop(t + attack + decay + 0.05);
  }

  setDraw(k) {
    if (!this.ctx) return;
    this.creakGain.gain.setTargetAtTime(k > 0 ? 0.03 + k * 0.05 : 0, this.ctx.currentTime, 0.05);
  }

  nock() { if (this.ctx) this.noiseHit({ type: 'highpass', freq: 3000, peak: 0.12, decay: 0.06 }); }

  twang(power = 1) {
    if (!this.ctx) return;
    this.tone(110 + power * 40, { type: 'triangle', peak: 0.25, decay: 0.25, slideTo: 70 });
    this.noiseHit({ type: 'bandpass', freq: 900, q: 1.5, peak: 0.25 * power + 0.08, attack: 0.01, decay: 0.35, sweepTo: 2500 });
  }

  thunk(panX = 0, big = false) {
    if (!this.ctx) return;
    const out = this.pan(panX);
    this.tone(big ? 90 : 160, { type: 'sine', peak: 0.35, decay: 0.15, slideTo: 60, out });
    this.noiseHit({ type: 'lowpass', freq: 1400, peak: 0.25, decay: 0.08, out });
  }

  thud(panX = 0) { if (this.ctx) this.noiseHit({ type: 'lowpass', freq: 500, peak: 0.12, decay: 0.12, out: this.pan(panX) }); }

  clank(panX = 0) {
    if (!this.ctx) return;
    const out = this.pan(panX);
    for (const [f, a] of [[1240, 0.12], [1860, 0.07], [2730, 0.05]]) this.tone(f, { type: 'square', peak: a, decay: 0.25, out });
  }

  grunt(panX = 0, low = false) {
    if (!this.ctx) return;
    const out = this.pan(panX);
    const base = (low ? 70 : 130) * (0.9 + Math.random() * 0.2);
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 1.3, t); o.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.3);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = low ? 400 : 700; f.Q.value = 4;
    const g = ctx.createGain(); this.env(g, t, 0.18, 0.02, 0.3);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.4);
  }

  pop(panX = 0) {
    if (!this.ctx) return;
    const out = this.pan(panX);
    this.noiseHit({ type: 'highpass', freq: 1200, peak: 0.35, decay: 0.12, out });
    this.tone(600, { peak: 0.1, decay: 0.1, slideTo: 200, out });
  }

  boom(panX = 0, size = 1) {
    if (!this.ctx) return;
    const out = this.pan(panX);
    this.noiseHit({ type: 'lowpass', freq: 900, peak: 0.6 * size, attack: 0.01, decay: 1.2 * size, sweepTo: 80, out });
    this.tone(70, { type: 'sine', peak: 0.5 * size, attack: 0.01, decay: 0.8, slideTo: 30, out });
  }

  gateHit() {
    if (!this.ctx) return;
    this.tone(55, { type: 'sine', peak: 0.45, decay: 0.4, slideTo: 40 });
    this.noiseHit({ type: 'lowpass', freq: 700, peak: 0.3, decay: 0.25 });
    this.noiseHit({ type: 'bandpass', freq: 2200, q: 3, peak: 0.08, decay: 0.12, attack: 0.04 });
  }

  horn() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1400, t + 0.4); f.frequency.linearRampToValueAtTime(500, t + 1.8);
    f.connect(this.master);
    for (const fr of [146.8, 220, 293.7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr * 0.97, t); o.frequency.linearRampToValueAtTime(fr, t + 0.2);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.25); g.gain.setValueAtTime(0.09, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      o.connect(g).connect(f); o.start(t); o.stop(t + 2);
    }
  }

  fanfare() {
    if (!this.ctx) return;
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.4]].forEach(([fr, dl]) => {
      this.tone(fr, { type: 'triangle', peak: 0.16, attack: 0.02, decay: 0.9, delay: dl });
      this.tone(fr * 2, { type: 'sine', peak: 0.05, attack: 0.02, decay: 0.9, delay: dl });
    });
  }

  sad() {
    if (!this.ctx) return;
    [[392, 0], [349.2, 0.3], [311.1, 0.6], [261.6, 0.9]].forEach(([fr, dl]) => this.tone(fr, { type: 'triangle', peak: 0.16, attack: 0.02, decay: 0.8, delay: dl }));
  }

  chime(combo = 1) {
    if (!this.ctx) return;
    const root = 659.25 * Math.pow(2, Math.min(combo - 1, 7) * 2 / 12);
    this.tone(root, { peak: 0.12, decay: 0.6 });
    this.tone(root * 1.5, { peak: 0.06, decay: 0.6, delay: 0.05 });
  }

  caw(panX = 0) {
    if (!this.ctx) return;
    const out = this.pan(panX), ctx = this.ctx;
    for (let k = 0; k < 2; k++) {
      const st = ctx.currentTime + k * 0.3;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(700, st); o.frequency.exponentialRampToValueAtTime(500, st + 0.2);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.06, st + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
      o.connect(f).connect(g).connect(out); o.start(st); o.stop(st + 0.25);
    }
  }

  sparkle() {
    if (!this.ctx) return;
    [0, 4, 7, 12, 16].forEach((n, i) => this.tone(880 * Math.pow(2, n / 12), { peak: 0.08, decay: 0.5, delay: i * 0.06 }));
  }

  update(dt) {
    if (!this.ctx) return;
    this.birdTimer -= dt;
    if (this.birdTimer < 0) { this.birdTimer = 9 + Math.random() * 14; this.tone(2400 + Math.random() * 800, { peak: 0.015, decay: 0.12, slideTo: 3200, out: this.pan(Math.random() * 2 - 1) }); }
  }
}
