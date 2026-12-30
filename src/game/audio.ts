/**
 * Cozy tactile ASMR Web Audio sound engine:
 * - Soft warm music-box lullaby loop balanced underneath crisp kitchen SFX.
 * - Robotic TTS is completely OFF by default (`voiceOn = false`), strictly opt-in
 *   via Settings and debounced to speak at most once per stage entry.
 * - All loops stop cleanly on Mute, Home/Book, Pause, or unmount.
 */

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private noteStep = 0;
  private muted = false;
  private musicOn = true;
  private voiceOn = false;
  private sfxOn = true;
  private get quiet() { return this.muted || !this.sfxOn; }
  private speechQueueId = 0;
  private lastStageSpeechKey = '';
  private lastSpeechTime = 0;

  private waterLoopSource: AudioBufferSourceNode | null = null;
  private waterLoopGain: GainNode | null = null;
  private sizzleLoopSource: AudioBufferSourceNode | null = null;
  private sizzleLoopGain: GainNode | null = null;

  private lastScrubTime = 0;
  private lastPeelTime = 0;
  private lastShakeTime = 0;
  private lastWhiskTime = 0;
  private lastOilTime = 0;
  private lastSqueezeTime = 0;

  // Gentle F-major pentatonic music-box lullaby notes (Hz)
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

  public stopAllLoops() {
    this.stopWaterLoop();
    this.stopSizzleLoop();
    this.stopBlender();
    this.cancelSpeech();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
      this.stopAllLoops();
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

  /** Sixteen-bar music box: bass, a slow broken chord and a wandering tune, all very quiet. */
  public startMusic() {
    if (this.musicTimer !== null || this.muted || !this.musicOn) return;
    if (typeof window === 'undefined') return;
    const chords = [
      [174.61, 220.0, 261.63], [146.83, 220.0, 293.66], [116.54, 233.08, 293.66], [130.81, 196.0, 261.63],
    ];
    this.musicTimer = window.setInterval(() => {
      const ctx = this.ctx;
      if (this.muted || !this.musicOn || !ctx || ctx.state !== 'running') return;
      const step = this.noteStep++;
      const chord = chords[Math.floor(step / 8) % chords.length];
      const at = ctx.currentTime + 0.02;
      if (step % 8 === 0) this.bell(chord[0], at, 2.6, 0.03, 'triangle');
      if (step % 2 === 0) this.bell(chord[1 + ((step / 2) % 2)], at, 1.5, 0.011, 'sine');
      const freq = this.melody[step % this.melody.length];
      const rest = Math.floor(step / 32) % 4 === 3;
      if (freq > 0 && !rest) {
        this.bell(freq * 2, at, 1.3, 0.017, 'sine');
        this.bell(freq * 4, at, 0.5, 0.004, 'sine');
      }
    }, 420);
  }

  private bell(freq: number, at: number, dur: number, vol: number, type: OscillatorType) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  public setSfxOn(on: boolean) {
    this.sfxOn = on;
    if (!on) this.stopAllLoops();
  }

  /** Called when the tab is hidden or shown again. */
  public setActive(active: boolean) {
    if (!this.ctx) return;
    if (active) this.ctx.resume().catch(() => {});
    else this.ctx.suspend().catch(() => {});
  }

  private blendNodes: { osc: OscillatorNode; gain: GainNode } | null = null;
  public startBlender() {
    if (this.quiet || this.blendNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain(), lp = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(148, ctx.currentTime + 0.5);
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.2);
    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start();
    this.blendNodes = { osc, gain };
  }
  public stopBlender() {
    const n = this.blendNodes;
    this.blendNodes = null;
    if (!n || !this.ctx) return;
    const t = this.ctx.currentTime;
    n.osc.frequency.exponentialRampToValueAtTime(50, t + 0.35);
    n.gain.gain.setTargetAtTime(0.0001, t, 0.1);
    n.osc.stop(t + 0.5);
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
    if (this.quiet) return;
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
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private softNoise(duration: number, filterFreq: number, volume: number, q = 1.5) {
    if (this.quiet) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.7;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(q, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  // Adorable soft capybara voice chirp (subtle non-verbal cue)
  public capyChirp(mood: 'happy' | 'curious' | 'gentle' = 'happy') {
    if (this.quiet) return;
    const jitter = 0.94 + Math.random() * 0.12;
    if (mood === 'happy') {
      this.tone(440 * jitter, 620 * jitter, 0.09, 'sine', 0.048, 0);
      this.tone(580 * jitter, 760 * jitter, 0.09, 'triangle', 0.036, 0.065);
    } else if (mood === 'curious') {
      this.tone(370 * jitter, 510 * jitter, 0.11, 'sine', 0.042, 0);
    } else {
      this.tone(380 * jitter, 320 * jitter, 0.1, 'sine', 0.035, 0);
    }
  }

  public playPop() {
    const jitter = 0.93 + Math.random() * 0.14;
    this.tone(340 * jitter, 590 * jitter, 0.08, 'sine', 0.095);
  }

  // Crisp ceramic/wood slot placement snap chime
  public playSlotSnap() {
    const jitter = 0.96 + Math.random() * 0.08;
    this.tone(280 * jitter, 140 * jitter, 0.055, 'triangle', 0.085, 0);
    this.tone(660 * jitter, 880 * jitter, 0.14, 'sine', 0.065, 0.03);
  }

  public playPick() {
    const jitter = 0.95 + Math.random() * 0.1;
    this.tone(410 * jitter, 670 * jitter, 0.09, 'triangle', 0.09);
    this.tone(650 * jitter, 840 * jitter, 0.1, 'sine', 0.06, 0.05);
  }

  public playWater() {
    this.softNoise(0.32, 1300, 0.085, 1.1);
    this.tone(520, 740, 0.11, 'sine', 0.045, 0.04);
  }

  public playWashClean() {
    this.tone(523.25, 659.25, 0.12, 'sine', 0.08, 0);
    this.tone(659.25, 783.99, 0.14, 'sine', 0.08, 0.075);
    this.tone(783.99, 1046.5, 0.2, 'triangle', 0.07, 0.15);
  }

  public playTrash() {
    this.tone(400, 175, 0.13, 'sine', 0.09, 0);
    this.tone(220, 130, 0.1, 'triangle', 0.065, 0.07);
  }

  public startWaterLoop() {
    if (this.quiet || this.waterLoopSource) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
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
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.16) * 0.78));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.16);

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
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        src.stop(now + 0.18);
      } else {
        src.stop();
      }
    } catch {
      // Ignore already stopped source
    }
  }

  public playScrubSwish(speed = 1) {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastScrubTime < 90) return;
    this.lastScrubTime = now;
    const clamped = Math.max(0.6, Math.min(1.6, speed));
    this.softNoise(0.095, 1750 + Math.random() * 520, 0.068 * clamped, 1.2);
    this.tone(490 + Math.random() * 110, 650, 0.055, 'sine', 0.022);
  }

  public playPeelScrape() {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastPeelTime < 105) return;
    this.lastPeelTime = now;
    this.softNoise(0.11, 2400 + Math.random() * 480, 0.072, 2.0);
    this.tone(560 + Math.random() * 90, 410, 0.065, 'triangle', 0.032);
  }

  // Crisp ASMR wooden cutting board thock (pitch-varied!)
  public playChop() {
    const jitter = 0.88 + Math.random() * 0.24;
    this.tone(245 * jitter, 88 * jitter, 0.07, 'triangle', 0.19, 0);
    this.tone(140 * jitter, 72 * jitter, 0.055, 'sine', 0.15, 0.005);
    this.softNoise(0.048, 1250 * jitter, 0.095, 1.8);
  }

  // Realistic crisp egg-crack crunch
  public playEggCrack() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.softNoise(0.035, 3400 * jitter, 0.13, 2.2);
    this.tone(1480 * jitter, 420 * jitter, 0.045, 'triangle', 0.075, 0);
    this.softNoise(0.055, 2100 * jitter, 0.09, 1.7);
  }

  public playStoveClick() {
    this.tone(190, 88, 0.05, 'square', 0.07, 0);
    this.softNoise(0.24, 720, 0.09, 1.4);
    this.tone(440, 587.33, 0.12, 'sine', 0.06, 0.07);
  }

  public playOilPour() {
    this.tone(360, 540, 0.13, 'sine', 0.075, 0);
    this.tone(440, 620, 0.14, 'sine', 0.07, 0.08);
    this.softNoise(0.28, 1950, 0.065, 1.2);
  }

  // Soft creamy squeeze sound for plate sauce drizzle
  public playSauceSqueeze() {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastSqueezeTime < 120) return;
    this.lastSqueezeTime = now;
    this.softNoise(0.09, 1450 + Math.random() * 350, 0.058, 2.4);
    this.tone(320 + Math.random() * 60, 440 + Math.random() * 60, 0.065, 'sine', 0.025);
  }

  public startSizzleLoop(intensity = 0.65) {
    if (this.quiet) return;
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
      const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 1.55 : 0;
      data[i] = Math.max(-1, Math.min(1, (Math.random() * 2 - 1) * 0.28 + crackle));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3000, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.02, Math.min(0.11, 0.078 * intensity)), now + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.sizzleLoopSource = src;
    this.sizzleLoopGain = gain;
  }

  public updateSizzleIntensity(intensity: number) {
    if (!this.sizzleLoopGain || !this.ctx || this.muted) return;
    const target = Math.max(0.015, Math.min(0.13, 0.078 * intensity));
    try {
      this.sizzleLoopGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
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
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        src.stop(now + 0.22);
      } else {
        src.stop();
      }
    } catch {
      // Ignore already stopped source
    }
  }

  public playPanClink() {
    if (this.quiet) return;
    this.tone(440, 290, 0.12, 'triangle', 0.11, 0);
    this.tone(920, 760, 0.2, 'sine', 0.06, 0.01);
  }

  public playOilGlug() {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastOilTime < 145) return;
    this.lastOilTime = now;
    this.tone(285 + Math.random() * 50, 470 + Math.random() * 60, 0.11, 'sine', 0.065);
    this.softNoise(0.1, 1850, 0.04, 1.8);
  }

  public playShakeSeasoning() {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastShakeTime < 95) return;
    this.lastShakeTime = now;
    this.softNoise(0.06, 3700 + Math.random() * 900, 0.065, 2.2);
    this.tone(980 + Math.random() * 180, 1180, 0.035, 'sine', 0.02);
  }

  public playWhiskSwoosh(speed = 1) {
    if (this.quiet) return;
    const now = performance.now();
    if (now - this.lastWhiskTime < 105) return;
    this.lastWhiskTime = now;
    const clamped = Math.max(0.6, Math.min(1.8, speed));
    this.softNoise(0.12, 950 + clamped * 380, 0.06 * clamped, 1.4);
    this.tone(260 + clamped * 70, 350 + clamped * 70, 0.085, 'sine', 0.026);
  }

  // Crisp toaster / pan ready DING!
  public playReadyChime() {
    if (this.quiet) return;
    this.tone(1174.66, 1174.66, 0.52, 'sine', 0.095, 0);
    this.tone(2349.32, 2349.32, 0.34, 'sine', 0.045, 0.01);
    this.tone(1567.98, 1567.98, 0.45, 'triangle', 0.05, 0.08);
  }

  public playSizzle() {
    this.softNoise(0.36, 2600, 0.088, 1.0);
    this.tone(480, 540, 0.08, 'sine', 0.04, 0.04);
  }

  public playStepClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.22, 'triangle', 0.085, idx * 0.075);
    });
  }

  public playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    const delays = [0, 0.09, 0.18, 0.28, 0.4, 0.49, 0.62];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.34, 'triangle', 0.095, delays[i]);
    });
  }

  public playPageFlip() {
    this.softNoise(0.14, 1500, 0.072, 1.5);
    this.tone(420, 510, 0.06, 'sine', 0.042);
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

  /**
   * Non-verbal chirp always works when unmuted; robotic TTS only runs when
   * explicitly opted in via Settings (`voiceOn === true`) AND debounced so it
   * never overlaps or repeats per tap/drag.
   */
  public speak(
    _text: string,
    options?: { chirp?: 'happy' | 'curious' | 'gentle'; interrupt?: boolean; stageKey?: string }
  ) {
    if (options?.chirp) {
      this.capyChirp(options.chirp);
    }
    // Strictly opt-in + stage-entry-only narration!
    if (this.muted || !this.voiceOn || !options?.stageKey) return;
    this.speakStageIntro(options.stageKey, _text);
  }

  public speakStageIntro(stageKey: string, text: string) {
    if (this.muted || !this.voiceOn) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = performance.now();
    if (stageKey === this.lastStageSpeechKey && now - this.lastSpeechTime < 4500) return;
    this.lastStageSpeechKey = stageKey;
    this.lastSpeechTime = now;

    const myId = ++this.speechQueueId;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.92;
      utter.pitch = 1.08;
      utter.volume = 0.78;
      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const warmEnglish =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            /samantha|karen|aria|jenny|natural|google us english|victoria/i.test(v.name)
        ) ?? voices.find((v) => v.lang.startsWith('en'));
      if (warmEnglish) utter.voice = warmEnglish;

      window.setTimeout(() => {
        if (myId !== this.speechQueueId || this.muted || !this.voiceOn) return;
        window.speechSynthesis.speak(utter);
      }, 120);
    } catch {
      // Speech synthesis unavailable
    }
  }
}

export const audio = new CozyAudioEngine();
