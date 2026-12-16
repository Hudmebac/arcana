// Small procedural sound engine — no external audio assets.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicVol = 0.55;
    this.sfxVol = 1;
    this.amb = null;
    this.wind = null;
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
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVol;
    // A gentle low-pass keeps the music warm and removes any harsh edge.
    const musicFilter = this.ctx.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 1100;
    musicFilter.Q.value = 0.4;
    this.musicBus.connect(musicFilter);
    musicFilter.connect(this.master);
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

  /* A soft, slow music bed: a warm pad that changes chord every few seconds
     with a sparse music-box line over it. All made from plain oscillators. */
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
    // A minor chords that sit well with the low forest drone.
    const chords = [
      [110.0, 220.0],   // A
      [130.81, 261.63], // C
      [82.41, 164.81],  // E
      [110.0, 220.0],   // A
    ];
    if (step % 16 === 0) {
      // Octave-only pad notes: no close low intervals, so no beating or buzz.
      const chord = chords[Math.floor(step / 16) % chords.length];
      chord.forEach((f, i) => this.musicVoice(f, 7.6, 0.03 - i * 0.01));
    }
    // Rest on a few steps so the melody stays light and unhurried.
    const inBar = step % 16;
    if (inBar === 4 || inBar === 12 || inBar === 15) return;
    // A minor pentatonic in a gentle register. Short notes do not overlap.
    const melody = [440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 329.63, 440.0];
    const f = melody[inBar];
    this.musicVoice(f, 0.42, 0.045);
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
    osc.type = type;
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
    this.tone(urgent ? 58 : 64, 0.14, 'sine', 0.07, { to: 40 });
    setTimeout(() => this.tone(urgent ? 52 : 58, 0.16, 'sine', 0.045, { to: 38 }), 150);
  }
  chirp() {
    const f = 1450 + Math.random() * 800;
    this.tone(f, 0.07, 'sine', 0.012, { to: f * 1.28 });
    setTimeout(() => this.tone(f * 0.92, 0.06, 'sine', 0.009, { to: f * 1.12 }), 110 + Math.random() * 80);
  }
  boom() { this.noise(0.5, 0.16, 320, 'lowpass'); this.tone(70, 0.4, 'sine', 0.16, { to: 40 }); }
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

  ambience(key) {
    if (!this.ensure()) return;
    this.startMusic();
    if (this.ambientKey === key) return;
    this.ambientKey = key;
    this.stopAmbience();
    const roots = {
      forest: 110,
      caverns: 98,
      stormpeak: 123,
      wastes: 87,
      highlands: 131,
      shadow: 82,
      village: 131,
    };
    // One soft sine per region. A single tone has no beat, so it cannot buzz.
    const f = roots[key] || roots.forest;
    const nodes = [];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    osc.type = 'sine';
    osc.frequency.value = f;
    gain.gain.value = 0.006;
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.05;
    lfoGain.gain.value = 0.003;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus || this.master);
    osc.start();
    lfo.start();
    nodes.push({ osc, gain, lfo });
    this.amb = nodes;

    // A soft wind bed under the drone, so the forest never sounds empty.
    const windLen = this.ctx.sampleRate * 2;
    const windFade = Math.floor(this.ctx.sampleRate * 0.25);
    const windBuf = this.ctx.createBuffer(1, windLen, this.ctx.sampleRate);
    const wd = windBuf.getChannelData(0);
    const raw = new Float32Array(windLen + windFade);
    for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 2 - 1) * 0.5;
    // Crossfade the ends so the loop has no click.
    for (let i = 0; i < windFade; i++) {
      const k = i / windFade;
      wd[i] = raw[i] * k + raw[windLen + i] * (1 - k);
    }
    for (let i = windFade; i < windLen; i++) wd[i] = raw[i];
    const wind = this.ctx.createBufferSource();
    wind.buffer = windBuf;
    wind.loop = true;
    const wf = this.ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 420;
    wf.Q.value = 0.6;
    const wg = this.ctx.createGain();
    wg.gain.value = 0.018;
    wind.connect(wf);
    wf.connect(wg);
    wg.connect(this.sfxBus || this.master);
    wind.start();
    this.wind = { wind, wg };
  }

  stopAmbience() {
    if (!this.amb || !this.ctx) return;
    const t = this.now();
    this.amb.forEach(({ osc, gain, lfo }) => {
      try {
        gain.gain.setTargetAtTime(0, t, 0.4);
        osc.stop(t + 1.6);
        lfo.stop(t + 1.6);
      } catch (e) { /* already stopped */ }
    });
    this.amb = null;
    if (this.wind) {
      try {
        this.wind.wg.gain.setTargetAtTime(0, t, 0.4);
        this.wind.wind.stop(t + 1.6);
      } catch (e) { /* already stopped */ }
      this.wind = null;
    }
  }
}

export const audio = new AudioEngine();
