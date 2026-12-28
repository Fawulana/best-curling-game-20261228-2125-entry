// Synthesised rink sounds — no assets: granite clack, slide rumble, brush
// swish and a small score chime, all from oscillators and filtered noise.

export class RinkAudio {
  constructor() { this.ctx = null; this.muted = false; this.rumble = null; }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch { this.ctx = null; }
  }

  noiseBuffer() {
    if (!this._noise) {
      const len = this.ctx.sampleRate;
      this._noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {           // pinkish, for ice and brushes
        const white = Math.random() * 2 - 1;
        last = last * 0.72 + white * 0.28;
        data[i] = last * 1.6;
      }
    }
    return this._noise;
  }

  clack(force = 0.6) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (const [freq, gain, decay] of [[2100, 0.5, 0.07], [3400, 0.28, 0.045], [950, 0.35, 0.11]]) {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq * (0.94 + Math.random() * 0.12);
      g.gain.setValueAtTime(gain * force, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t); osc.stop(t + decay + 0.02);
    }
  }

  setRumble(level) {  // level 0..1 follows the delivered stone's speed
    if (!this.ctx || this.muted) level = 0;
    if (level > 0.02 && !this.rumble) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(); src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      const gain = this.ctx.createGain(); gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start();
      this.rumble = { src, gain, filter };
    }
    if (this.rumble) {
      const t = this.ctx.currentTime;
      this.rumble.gain.gain.setTargetAtTime(level * 0.16, t, 0.08);
      this.rumble.filter.frequency.setTargetAtTime(300 + level * 700, t, 0.1);
      if (level <= 0.02) {
        const old = this.rumble; this.rumble = null;
        setTimeout(() => { try { old.src.stop(); } catch { /* already still */ } }, 350);
      }
    }
  }

  swish() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.16);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.14, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t); src.stop(t + 0.26);
  }

  chime(good = true) {
    if (!this.ctx || this.muted) return;
    const notes = good ? [659.25, 783.99, 987.77] : [392, 329.63];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.13;
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.6);
    });
  }
}
