// Small procedural sound engine — no external audio assets.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicVol = 0.55;
    this.sfxVol = 1;
    this.ambientKey = null;
    this.last = {};
    this.musicBus = null;
    this.sfxBus = null;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    // Effects and music have their own gain, so one can be turned down alone.
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    // Cut rumble below 55 Hz so low sound effects do not rattle a speaker.
    const sfxHigh = this.ctx.createBiquadFilter();
    sfxHigh.type = "highpass";
    sfxHigh.frequency.value = 55;
    sfxHigh.Q.value = 0.5;
    this.sfxBus.connect(sfxHigh);
    sfxHigh.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVol;
    // Cut low frequencies so no bass note can hum or rattle a speaker, then
    // soften the top so the music stays warm and never harsh.
    const musicHigh = this.ctx.createBiquadFilter();
    musicHigh.type = "highpass";
    musicHigh.frequency.value = 220;
    musicHigh.Q.value = 0.5;
    const musicLow = this.ctx.createBiquadFilter();
    musicLow.type = "lowpass";
    musicLow.frequency.value = 2400;
    musicLow.Q.value = 0.3;
    this.musicBus.connect(musicHigh);
    musicHigh.connect(musicLow);
    musicLow.connect(this.master);
    return true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }

  setMusicVolume(v) {
    this.musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.08);
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.08);
  }

  /* A soft, slow music-box line made from plain sine oscillators. Every note
     is in the middle register and fades out before the next one starts, so
     there are no low tones, overlaps or buzz. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicStep = 0;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 470);
  }

  musicVoice(freq, dur, vol) {
    if (!this.ctx || !this.musicBus) return;
    const t = this.ctx.currentTime + 0.03;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    // Pure sine tones sound soft and round, with no buzz or harsh harmonics.
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.22, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.06);
  }

  scheduleMusic() {
    if (!this.ctx || this.ctx.state !== "running" || this.muted || this.musicVol <= 0) return;
    const step = this.musicStep++;
    // Rest on several steps so the line stays light and unhurried.
    const inBar = step % 16;
    if (inBar === 4 || inBar === 5 || inBar === 12 || inBar === 13 || inBar === 15) return;
    // A minor pentatonic in a gentle middle register. Each note ends well
    // before the next starts, so notes never overlap or beat together.
    const melody = [440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 440.0];
    const f = melody[inBar];
    this.musicVoice(f, 0.34, 0.04);
  }

  now() { return this.ctx ? this.ctx.currentTime : 0; }

  throttle(key, ms) {
    const t = performance.now();
    if (this.last[key] && t - this.last[key] < ms) return false;
    this.last[key] = t;
    return true;
  }

  tone(freq, dur = 0.2, type = 'sine', vol = 0.2, opts = {}) {
    if (!this.ensure() || this.muted) return;
    const t = this.now();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    // Sawtooth and square waves sound harsh and buzzy, so use a soft triangle.
    osc.type = type === 'sawtooth' || type === 'square' ? 'triangle' : type;
    osc.frequency.setValueAtTime(freq, t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (opts.filter) {
      const f = this.ctx.createBiquadFilter();
      f.type = opts.filterType || 'lowpass';
      f.frequency.value = opts.filter;
      node.connect(f);
      node = f;
    }
    node.connect(gain);
    gain.connect(this.sfxBus || this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(dur = 0.3, vol = 0.15, freq = 1200, type = 'highpass') {
    if (!this.ensure() || this.muted) return;
    const t = this.now();
    const frames = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(f);
    f.connect(gain);
    gain.connect(this.sfxBus || this.master);
    src.start(t);
  }

  ui() { if (this.throttle('ui', 40)) this.tone(660, 0.07, 'triangle', 0.05); }

  cast(element) {
    if (!this.throttle('cast' + element, 60)) return;
    const map = {
      fire: [300, 'sawtooth', 180],
      water: [520, 'sine', 300],
      earth: [150, 'triangle', 90],
      storm: [720, 'sawtooth', 340],
      light: [880, 'sine', 640],
      shadow: [240, 'triangle', 150],
    };
    const [f, type, to] = map[element] || map.fire;
    this.tone(f, 0.16, type, 0.07, { to, filter: 2400 });
    if (this.throttle('castAir', 90)) this.noise(0.14, 0.035, element === 'storm' ? 2600 : 1700, 'highpass');
  }

  fusion() {
    [392, 494, 587, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'sine', 0.06), i * 45));
    this.noise(0.25, 0.05, 600, 'lowpass');
  }

  hit() { if (this.throttle('hit', 45)) this.noise(0.09, 0.09, 1800); }
  step(fast = false) {
    if (!this.throttle('step', 100)) return;
    this.noise(fast ? 0.09 : 0.12, fast ? 0.05 : 0.04, 900, 'lowpass');
    this.tone(fast ? 98 : 84, 0.09, 'sine', 0.028, { to: 52 });
  }
  tell(type) {
    if (!this.throttle('tell', 240)) return;
    const f = type === 'hound' ? 120 : type === 'wisp' ? 260 : 190;
    this.tone(f, 0.22, 'sawtooth', 0.045, { to: f * 0.7, filter: 700 });
  }
  defeat() {
    this.tone(240, 0.5, 'triangle', 0.05, { to: 90, filter: 900 });
    this.noise(0.32, 0.05, 700, 'lowpass');
  }
  heartbeat(urgent = false) {
    if (!this.throttle('heart', 500)) return;
    this.tone(urgent ? 74 : 82, 0.14, 'sine', 0.07, { to: 58 });
    setTimeout(() => this.tone(urgent ? 68 : 74, 0.16, 'sine', 0.045, { to: 56 }), 150);
  }
  chirp() {
    const f = 1450 + Math.random() * 800;
    this.tone(f, 0.07, 'sine', 0.012, { to: f * 1.28 });
    setTimeout(() => this.tone(f * 0.92, 0.06, 'sine', 0.009, { to: f * 1.12 }), 110 + Math.random() * 80);
  }
  boom() { this.noise(0.5, 0.16, 320, 'lowpass'); this.tone(95, 0.4, 'sine', 0.16, { to: 60 }); }
  pickup() { this.tone(880, 0.09, 'triangle', 0.05, { to: 1320 }); }
  hurt() { this.tone(180, 0.18, 'sawtooth', 0.09, { to: 90, filter: 900 }); this.noise(0.12, 0.05, 700); }
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.07), i * 90)); }
  restore() {
    [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.9, 'sine', 0.055), i * 130));
    this.noise(1.4, 0.04, 900, 'lowpass');
  }
  ward() { this.tone(120, 0.6, 'sawtooth', 0.05, { to: 300, filter: 600 }); }
  portal() { this.tone(300, 0.5, 'sine', 0.05, { to: 900 }); }
  roar() { this.tone(90, 0.8, 'sawtooth', 0.1, { to: 55, filter: 420 }); this.noise(0.7, 0.05, 300); }
  deny() { this.tone(220, 0.1, 'square', 0.04, { to: 160 }); }

  // The soft sine music is the only background sound. There is no wind,
  // hiss or drone noise bed, so nothing buzzes under or between the notes.
  // The region key stays set so forest birds know where to sing.
  ambience(key) {
    if (!this.ensure()) return;
    this.startMusic();
    this.ambientKey = key;
  }
}

export const audio = new AudioEngine();
