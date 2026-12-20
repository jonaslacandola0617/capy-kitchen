/**
 * Cozy Web Audio sound effects, gentle music-box lullaby loop,
 * adorable capybara chirps, and Web Speech API voice guidance.
 */

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private noteStep = 0;
  private muted = false;
  private musicOn = true;
  private voiceOn = true;
  private speechQueueId = 0;
  private waterLoopSource: AudioBufferSourceNode | null = null;
  private waterLoopGain: GainNode | null = null;
  private lastScrubTime = 0;
  private lastPeelTime = 0;
  private sizzleLoopSource: AudioBufferSourceNode | null = null;
  private sizzleLoopGain: GainNode | null = null;
  private lastShakeTime = 0;
  private lastWhiskTime = 0;
  private lastOilTime = 0;

  // Gentle F-major pentatonic music box lullaby notes (Hz)
  private readonly melody = [
    349.23, 440.0, 523.25, 440.0,
    392.0, 523.25, 440.0, 0,
    349.23, 523.25, 587.33, 523.25,
    440.0, 392.0, 349.23, 0,
    293.66, 392.0, 440.0, 392.0,
    349.23, 440.0, 523.25, 0,
    587.33, 523.25, 440.0, 392.0,
    349.23, 0, 261.63, 0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && this.musicOn && !this.muted) {
      this.startMusic();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
      this.stopWaterLoop();
      this.stopSizzleLoop();
      this.cancelSpeech();
    } else if (this.musicOn) {
      this.startMusic();
    }
  }

  public setMusicOn(musicOn: boolean) {
    this.musicOn = musicOn;
    if (!musicOn) {
      this.stopMusic();
    } else if (!this.muted) {
      this.startMusic();
    }
  }

  public setVoiceOn(voiceOn: boolean) {
    this.voiceOn = voiceOn;
    if (!voiceOn) {
      this.cancelSpeech();
    }
  }

  public startMusic() {
    if (this.musicTimer !== null || this.muted || !this.musicOn) return;
    if (typeof window === 'undefined') return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicOn) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = this.melody[this.noteStep % this.melody.length];
      this.noteStep += 1;
      if (freq <= 0) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Soft warm music-box chime envelope
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    }, 520);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private softNoise(duration: number, filterFreq: number, volume: number) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(1.6, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  // Adorable capybara voice chirp (soft melodic syllable)
  public capyChirp(mood: 'happy' | 'curious' | 'gentle' = 'happy') {
    if (this.muted) return;
    const jitter = 0.94 + Math.random() * 0.12;
    if (mood === 'happy') {
      this.tone(420 * jitter, 620 * jitter, 0.11, 'sine', 0.07, 0);
      this.tone(560 * jitter, 760 * jitter, 0.12, 'triangle', 0.055, 0.08);
    } else if (mood === 'curious') {
      this.tone(360 * jitter, 490 * jitter, 0.14, 'sine', 0.06, 0);
    } else {
      this.tone(390 * jitter, 330 * jitter, 0.14, 'sine', 0.05, 0);
      this.tone(330 * jitter, 410 * jitter, 0.14, 'sine', 0.045, 0.11);
    }
  }

  public playPop() {
    const jitter = 0.93 + Math.random() * 0.14;
    this.tone(330 * jitter, 580 * jitter, 0.09, 'sine', 0.09);
  }

  public playPick() {
    const jitter = 0.95 + Math.random() * 0.1;
    this.tone(390 * jitter, 650 * jitter, 0.1, 'triangle', 0.08);
    this.tone(620 * jitter, 790 * jitter, 0.09, 'sine', 0.05, 0.06);
  }

  public playWater() {
    this.softNoise(0.32, 1300, 0.06);
    this.tone(520, 740, 0.12, 'sine', 0.045, 0.04);
    this.tone(680, 920, 0.12, 'sine', 0.04, 0.12);
  }

  public playWashClean() {
    this.tone(523.25, 659.25, 0.12, 'sine', 0.07, 0);
    this.tone(659.25, 783.99, 0.14, 'sine', 0.07, 0.08);
    this.tone(783.99, 1046.5, 0.18, 'triangle', 0.055, 0.16);
  }

  public playTrash() {
    this.tone(420, 190, 0.14, 'sine', 0.08, 0);
    this.tone(240, 150, 0.12, 'triangle', 0.06, 0.09);
  }

  public startWaterLoop() {
    if (this.muted || this.waterLoopSource) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Soft pink-ish filtered noise buffer (2s seamless loop)
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 0.7));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.Q.setValueAtTime(0.75, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.waterLoopSource = src;
    this.waterLoopGain = gain;
  }

  public stopWaterLoop() {
    const src = this.waterLoopSource;
    const gain = this.waterLoopGain;
    this.waterLoopSource = null;
    this.waterLoopGain = null;
    if (!src || !gain) return;
    try {
      const ctx = this.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        src.stop(now + 0.19);
      } else {
        src.stop();
      }
    } catch {
      // Ignore already stopped source
    }
  }

  public playScrubSwish(speed = 1) {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastScrubTime < 95) return;
    this.lastScrubTime = now;
    const clamped = Math.max(0.6, Math.min(1.6, speed));
    this.softNoise(0.095, 1650 + Math.random() * 520, 0.042 * clamped);
    this.tone(480 + Math.random() * 110, 620, 0.06, 'sine', 0.018);
  }

  public playPeelScrape() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastPeelTime < 110) return;
    this.lastPeelTime = now;
    this.softNoise(0.11, 2200 + Math.random() * 450, 0.048);
    this.tone(540 + Math.random() * 90, 390, 0.075, 'triangle', 0.025);
  }

  public playChop() {
    const jitter = 0.92 + Math.random() * 0.16;
    // Warm woody cutting board tok!
    this.tone(210 * jitter, 95 * jitter, 0.065, 'triangle', 0.13, 0);
    this.softNoise(0.05, 900, 0.055);
  }

  public playStoveClick() {
    this.tone(180, 90, 0.05, 'square', 0.05, 0);
    this.softNoise(0.28, 650, 0.075);
    this.tone(440, 587.33, 0.14, 'sine', 0.05, 0.08);
  }

  public playOilPour() {
    this.tone(360, 520, 0.14, 'sine', 0.06, 0);
    this.tone(440, 620, 0.14, 'sine', 0.055, 0.09);
    this.softNoise(0.3, 2100, 0.045);
  }

  public startSizzleLoop(intensity = 0.6) {
    if (this.muted) return;
    if (this.sizzleLoopSource && this.sizzleLoopGain && this.ctx) {
      this.updateSizzleIntensity(intensity);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Soft crackly high-frequency hiss with gentle sparse pops
      const crackle = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 1.4 : 0;
      data[i] = Math.max(-1, Math.min(1, (Math.random() * 2 - 1) * 0.24 + crackle));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.015, Math.min(0.09, 0.055 * intensity)), now + 0.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.sizzleLoopSource = src;
    this.sizzleLoopGain = gain;
  }

  public updateSizzleIntensity(intensity: number) {
    if (!this.sizzleLoopGain || !this.ctx || this.muted) return;
    const target = Math.max(0.01, Math.min(0.11, 0.055 * intensity));
    try {
      this.sizzleLoopGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    } catch {
      // Ignore closed context
    }
  }

  public stopSizzleLoop() {
    const src = this.sizzleLoopSource;
    const gain = this.sizzleLoopGain;
    this.sizzleLoopSource = null;
    this.sizzleLoopGain = null;
    if (!src || !gain) return;
    try {
      const ctx = this.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        src.stop(now + 0.24);
      } else {
        src.stop();
      }
    } catch {
      // Ignore already stopped source
    }
  }

  public playPanClink() {
    if (this.muted) return;
    this.tone(420, 290, 0.12, 'triangle', 0.09, 0);
    this.tone(860, 740, 0.18, 'sine', 0.045, 0.01);
  }

  public playOilGlug() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastOilTime < 150) return;
    this.lastOilTime = now;
    this.tone(290 + Math.random() * 50, 460 + Math.random() * 60, 0.11, 'sine', 0.048);
    this.softNoise(0.1, 1850, 0.028);
  }

  public playShakeSeasoning() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastShakeTime < 100) return;
    this.lastShakeTime = now;
    this.softNoise(0.06, 3600 + Math.random() * 900, 0.042);
    this.tone(920 + Math.random() * 180, 1120, 0.035, 'sine', 0.014);
  }

  public playWhiskSwoosh(speed = 1) {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastWhiskTime < 110) return;
    this.lastWhiskTime = now;
    const clamped = Math.max(0.6, Math.min(1.8, speed));
    this.softNoise(0.12, 920 + clamped * 380, 0.038 * clamped);
    this.tone(260 + clamped * 70, 340 + clamped * 70, 0.09, 'sine', 0.018);
  }

  public playReadyChime() {
    if (this.muted) return;
    this.tone(587.33, 587.33, 0.22, 'sine', 0.065, 0);
    this.tone(783.99, 783.99, 0.28, 'triangle', 0.055, 0.09);
    this.tone(1046.5, 1046.5, 0.36, 'sine', 0.05, 0.19);
  }

  public playSizzle() {
    this.softNoise(0.34, 2400, 0.055);
    this.tone(480, 540, 0.09, 'sine', 0.035, 0.05);
  }

  public playStepClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.22, 'triangle', 0.07, idx * 0.075);
    });
  }

  public playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    const delays = [0, 0.09, 0.18, 0.28, 0.4, 0.49, 0.62];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.34, 'triangle', 0.08, delays[i]);
    });
  }

  public playPageFlip() {
    this.softNoise(0.14, 1500, 0.05);
    this.tone(420, 510, 0.06, 'sine', 0.035);
  }

  public cancelSpeech() {
    this.speechQueueId += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech errors
      }
    }
  }

  public speak(text: string, options?: { chirp?: 'happy' | 'curious' | 'gentle'; interrupt?: boolean }) {
    if (options?.chirp) {
      this.capyChirp(options.chirp);
    }
    if (this.muted || !this.voiceOn) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const myId = ++this.speechQueueId;
    try {
      if (options?.interrupt !== false) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.88;
      utter.pitch = 1.18;
      utter.volume = 0.9;

      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const warmEnglish =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            /samantha|karen|zira|aria|jenny|natural|google us english|victoria/i.test(v.name)
        ) ?? voices.find((v) => v.lang.startsWith('en'));
      if (warmEnglish) {
        utter.voice = warmEnglish;
      }

      window.setTimeout(() => {
        if (myId !== this.speechQueueId || this.muted || !this.voiceOn) return;
        window.speechSynthesis.speak(utter);
      }, 60);
    } catch {
      // Speech synthesis unavailable in restricted browsers
    }
  }
}

export const audio = new CozyAudioEngine();
