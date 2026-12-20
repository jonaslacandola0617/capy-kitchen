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
