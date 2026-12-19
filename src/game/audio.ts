// SISHNA WORLD — procedural audio engine (Web Audio API)
// Original generative music per mood + SFX. No external audio files needed,
// fully offline-friendly and royalty-free.

type Mood = 'menu' | 'island' | 'night' | 'birthday' | 'arcade' | 'college' | 'cafe' | 'tech' | 'home' | 'town' | 'nature' | 'plaza' | 'off';

const CHORDS: Record<Exclude<Mood, 'off'>, number[][]> = {
  // frequency sets (Hz) — simple warm progressions
  menu: [
    [261.6, 329.6, 392.0],      // C E G
    [220.0, 261.6, 329.6],      // A C E
    [174.6, 220.0, 261.6],      // F A C
    [196.0, 246.9, 293.7]       // G B D
  ],
  island: [
    [261.6, 329.6, 392.0, 493.9],
    [196.0, 246.9, 293.7, 392.0],
    [220.0, 277.2, 329.6, 415.3],
    [174.6, 220.0, 261.6, 349.2]
  ],
  night: [
    [220.0, 261.6, 329.6],
    [196.0, 233.1, 293.7],
    [174.6, 207.7, 261.6],
    [164.8, 196.0, 246.9]
  ],
  birthday: [
    [261.6, 329.6, 392.0, 523.3],
    [233.1, 293.7, 349.2, 466.2],
    [220.0, 277.2, 329.6, 440.0],
    [196.0, 246.9, 293.7, 392.0]
  ],
  arcade: [
    [261.6, 392.0, 523.3],
    [293.7, 440.0, 587.3],
    [349.2, 523.3, 698.5],
    [392.0, 587.3, 784.0]
  ],
  college: [
    [220.0, 277.2, 329.6],
    [246.9, 293.7, 369.9],
    [196.0, 246.9, 293.7],
    [220.0, 261.6, 329.6]
  ],
  cafe: [
    [233.1, 293.7, 349.2],
    [220.0, 261.6, 329.6],
    [261.6, 329.6, 392.0],
    [196.0, 233.1, 293.7]
  ],
  tech: [
    [174.6, 220.0, 261.6],
    [164.8, 207.7, 246.9],
    [196.0, 246.9, 293.7],
    [185.0, 233.1, 277.2]
  ],
  home: [
    [261.6, 329.6, 392.0],
    [293.7, 369.9, 440.0],
    [349.2, 440.0, 523.3],
    [293.7, 349.2, 440.0]
  ],
  town: [
    [220.0, 261.6, 329.6],
    [246.9, 311.1, 369.9],
    [196.0, 246.9, 293.7],
    [220.0, 277.2, 329.6]
  ],
  nature: [
    [196.0, 246.9, 293.7],
    [174.6, 220.0, 261.6],
    [220.0, 277.2, 329.6],
    [164.8, 196.0, 246.9]
  ],
  plaza: [
    [277.2, 329.6, 415.3],
    [311.1, 369.9, 466.2],
    [261.6, 329.6, 392.0],
    [293.7, 349.2, 440.0]
  ]
};

const TEMPO: Record<Exclude<Mood, 'off'>, number> = { menu: 3200, island: 2600, night: 3600, birthday: 2200, arcade: 1600, college: 3000, cafe: 2800, tech: 2400, home: 3400, town: 2600, nature: 3200, plaza: 2400 };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterMusic: GainNode | null = null;
  private masterSfx: GainNode | null = null;
  private musicTimer: number | null = null;
  private chordIdx = 0;
  private arpStep = 0;
  private mood: Mood = 'off';
  musicVolume = 0.5;
  sfxVolume = 0.7;

  private ensure() {
    if (this.ctx) return this.ctx;
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.masterMusic = this.ctx.createGain();
      this.masterMusic.gain.value = this.musicVolume * 0.16;
      this.masterMusic.connect(this.ctx.destination);
      this.masterSfx = this.ctx.createGain();
      this.masterSfx.gain.value = this.sfxVolume * 0.5;
      this.masterSfx.connect(this.ctx.destination);
    } catch { /* no audio */ }
    return this.ctx;
  }

  unlock() { // call from a user gesture
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  setMusicVolume(v: number) {
    this.musicVolume = v;
    if (this.masterMusic) this.masterMusic.gain.value = v * 0.16;
  }

  setSfxVolume(v: number) {
    this.sfxVolume = v;
    if (this.masterSfx) this.masterSfx.gain.value = v * 0.5;
  }

  setMood(mood: Mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    this.chordIdx = 0;
    if (this.musicTimer !== null) { window.clearInterval(this.musicTimer); this.musicTimer = null; }
    if (mood === 'off') return;
    this.ensure();
    if (!this.ctx) return;
    const tempo = TEMPO;
    this.musicTimer = window.setInterval(() => this.playChord(), tempo[mood]);
    this.playChord();
  }

  private playChord() {
    if (!this.ctx || !this.masterMusic || this.mood === 'off') return;
    const chords = CHORDS[this.mood];
    const chord = chords[this.chordIdx % chords.length];
    this.chordIdx++;
    const now = this.ctx.currentTime;
    // warm pad
    chord.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = f / 2;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.9 / chord.length, now + 0.9);
      gain.gain.linearRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(gain); gain.connect(this.masterMusic!);
      osc.start(now); osc.stop(now + 3.6);
      if (i === 0) {
        // shimmer octave
        const o2 = this.ctx!.createOscillator();
        const g2 = this.ctx!.createGain();
        o2.type = 'triangle'; o2.frequency.value = f * 2;
        g2.gain.setValueAtTime(0, now);
        g2.gain.linearRampToValueAtTime(0.08, now + 1.2);
        g2.gain.linearRampToValueAtTime(0.0001, now + 3.0);
        o2.connect(g2); g2.connect(this.masterMusic!);
        o2.start(now); o2.stop(now + 3.2);
      }
    });
    // gentle arpeggio melody
    const steps = this.mood === 'arcade' ? 8 : 4;
    for (let s = 0; s < steps; s++) {
      const f = chord[(this.arpStep + s) % chord.length] * (this.mood === 'arcade' ? 2 : 1.5);
      const t = now + s * (TEMPO[this.mood] / 1000 / steps);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.mood === 'arcade' ? 'square' : 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(this.mood === 'arcade' ? 0.12 : 0.1, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain); gain.connect(this.masterMusic);
      osc.start(t); osc.stop(t + 0.4);
    }
    this.arpStep++;
  }

  // ---------- SFX ----------
  private blip(freq: number, dur: number, type: OscillatorType, vol = 0.4, slide = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.masterSfx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain); gain.connect(this.masterSfx);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  click() { this.blip(660, 0.08, 'triangle', 0.35, 120); }
  pop() { this.blip(880, 0.06, 'sine', 0.5, -500); }
  jump() { this.blip(300, 0.18, 'sine', 0.3, 300); }
  pickup() { this.blip(700, 0.1, 'triangle', 0.4, 500); setTimeout(() => this.blip(1050, 0.14, 'triangle', 0.35, 300), 70); }
  reward() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.22, 'triangle', 0.4), i * 110));
  }
  achievement() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 'sine', 0.45), i * 130));
  }
  wrong() { this.blip(220, 0.25, 'sawtooth', 0.25, -80); }
  blow() {
    const ctx = this.ensure();
    if (!ctx || !this.masterSfx) return;
    const now = ctx.currentTime;
    const len = 0.35, rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * len, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(filter); filter.connect(gain); gain.connect(this.masterSfx);
    src.start(now);
  }
  firework() { this.blip(180, 0.5, 'sawtooth', 0.2, 900); }
  typewriter() { this.blip(1100 + Math.random() * 300, 0.03, 'square', 0.08); }
}

export const audio = new AudioEngine();
