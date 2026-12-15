// All sound is synthesised with Web Audio: no audio files.
export class Sound {
  constructor() { this.ctx = null; this.master = null; this.windGain = null; this.rumbleGain = null; this.lastClack = 0; }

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
    const wind = this.loopNoise('bandpass', 700, 0.6);
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.02; wind.connect(this.windGain).connect(this.master);
    const rumble = this.loopNoise('lowpass', 90, 1);
    this.rumbleGain = ctx.createGain(); this.rumbleGain.gain.value = 0; rumble.connect(this.rumbleGain).connect(this.master);
    this.birdTimer = 3;
  }

  loopNoise(type, freq, q) {
    const src = this.ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    src.connect(f); src.start();
    return f;
  }

  env(g, t, peak, attack, decay) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay); }

  tone(freq, { type = 'sine', peak = 0.2, attack = 0.005, decay = 0.3, delay = 0, slideTo = 0 } = {}) {
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + attack + decay);
    const g = ctx.createGain(); this.env(g, t, peak, attack, decay);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + attack + decay + 0.05);
  }

  // Wooden "tok": pitch from block size, loudness from impact speed.
  clack(size = 0.12, speed = 1) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastClack < 0.035) return;
    this.lastClack = now;
    const v = Math.min(1, speed / 1.5);
    const f = 1500 - Math.min(size, 0.4) * 2200 + Math.random() * 120;
    this.tone(f, { type: 'triangle', peak: 0.05 + v * 0.25, decay: 0.07 });
    this.tone(f * 2.7, { type: 'sine', peak: 0.02 + v * 0.06, decay: 0.04 });
  }

  grab() { if (this.ctx) { this.tone(520, { peak: 0.12, decay: 0.12, slideTo: 880 }); } }
  drop() { if (this.ctx) this.tone(700, { peak: 0.08, decay: 0.1, slideTo: 420 }); }
  appear() { if (!this.ctx) return; [0, 4, 7].forEach((n, i) => this.tone(660 * Math.pow(2, n / 12), { peak: 0.06, decay: 0.3, delay: i * 0.05 })); }

  ding(level = 0) {
    if (!this.ctx) return;
    const root = 523.25 * Math.pow(2, Math.min(level, 10) * 2 / 12);
    this.tone(root, { peak: 0.14, decay: 0.7 }); this.tone(root * 1.5, { peak: 0.07, decay: 0.7, delay: 0.06 }); this.tone(root * 2, { peak: 0.05, decay: 0.8, delay: 0.12 });
  }

  lost() { if (this.ctx) { this.tone(330, { type: 'triangle', peak: 0.12, decay: 0.25, slideTo: 200 }); } }

  setWind(strength) { if (this.ctx) this.windGain.gain.setTargetAtTime(0.02 + strength * 0.06, this.ctx.currentTime, 0.5); }
  setRumble(k) { if (this.ctx) this.rumbleGain.gain.setTargetAtTime(k * 0.8, this.ctx.currentTime, 0.1); }

  warn() { if (!this.ctx) return; for (let k = 0; k < 3; k++) this.tone(880, { type: 'square', peak: 0.05, decay: 0.12, delay: k * 0.22 }); }

  fanfare() {
    if (!this.ctx) return;
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.4]].forEach(([fr, dl]) => {
      this.tone(fr, { type: 'triangle', peak: 0.16, attack: 0.02, decay: 0.9, delay: dl });
      this.tone(fr * 2, { peak: 0.05, attack: 0.02, decay: 0.9, delay: dl });
    });
  }

  update(dt) {
    if (!this.ctx) return;
    this.birdTimer -= dt;
    if (this.birdTimer < 0) {
      this.birdTimer = 6 + Math.random() * 10;
      const base = 2200 + Math.random() * 900;
      for (let k = 0; k < 3; k++) this.tone(base * (1 + k * 0.08), { peak: 0.012, decay: 0.08, delay: k * 0.12, slideTo: base * 1.3 });
    }
  }
}
