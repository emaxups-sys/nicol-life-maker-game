import type { AudioSettings } from '../types/game';
import type { FootstepFoot, FootstepSurface } from '../engine/walkAnimation';

export type SfxType =
  | 'click'
  | 'confirm'
  | 'cancel'
  | 'page'
  | 'coin'
  | 'reward'
  | 'alert'
  | 'hit'
  | 'magic'
  | 'step'
  | 'chest'
  | 'pickup'
  | 'defend'
  | 'detect';
export type MusicThemeId =
  | 'menu'
  | 'hogar'
  | 'academia'
  | 'ciudad'
  | 'tienda'
  | 'parque'
  | 'exploracion'
  | 'cueva'
  | 'combate'
  | 'jefe'
  | 'victoria'
  | 'derrota'
  | 'torneo'
  | 'festival'
  | 'epilogo';

export interface CustomTrackRecord {
  scene: string;
  fileName: string;
  dataUrl: string;
  importedAt: string;
}

interface ThemeSpec {
  tempoMs: number;
  chords: number[][];
  melody: number[];
  bass: number[];
  wave: OscillatorType;
  ambientTone: number;
  percussive?: boolean;
}

const THEME_SPECS: Record<MusicThemeId, ThemeSpec> = {
  menu: {
    tempoMs: 520,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    melody: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 493.88],
    bass: [130.81, 110.0, 87.31, 98.0],
    wave: 'triangle',
    ambientTone: 196.0,
  },
  hogar: {
    tempoMs: 500,
    chords: [
      [261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0],
      [246.94, 293.66, 392.0],
      [261.63, 329.63, 392.0],
    ],
    melody: [523.25, 587.33, 659.25, 523.25, 440.0, 493.88, 523.25, 392.0],
    bass: [130.81, 146.83, 123.47, 130.81],
    wave: 'sine',
    ambientTone: 174.61,
  },
  academia: {
    tempoMs: 420,
    chords: [
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [220.0, 277.18, 329.63],
    ],
    melody: [587.33, 659.25, 739.99, 587.33, 493.88, 587.33, 659.25, 554.37],
    bass: [146.83, 123.47, 98.0, 110.0],
    wave: 'triangle',
    ambientTone: 220.0,
  },
  ciudad: {
    tempoMs: 390,
    chords: [
      [329.63, 392.0, 493.88],
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
      [196.0, 246.94, 392.0],
    ],
    melody: [659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99],
    bass: [164.81, 130.81, 146.83, 98.0],
    wave: 'triangle',
    ambientTone: 246.94,
  },
  tienda: {
    tempoMs: 380,
    chords: [
      [349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 440.0],
    ],
    melody: [698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 440.0],
    bass: [174.61, 130.81, 146.83, 130.81],
    wave: 'sine',
    ambientTone: 261.63,
  },
  parque: {
    tempoMs: 560,
    chords: [
      [261.63, 329.63, 440.0],
      [220.0, 293.66, 349.23],
      [196.0, 261.63, 329.63],
      [174.61, 220.0, 293.66],
    ],
    melody: [523.25, 440.0, 523.25, 659.25, 587.33, 440.0, 392.0, 440.0],
    bass: [130.81, 110.0, 98.0, 87.31],
    wave: 'sine',
    ambientTone: 164.81,
  },
  exploracion: {
    tempoMs: 440,
    chords: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [164.81, 207.65, 246.94],
    ],
    melody: [440.0, 523.25, 493.88, 392.0, 349.23, 440.0, 392.0, 329.63],
    bass: [110.0, 98.0, 87.31, 82.41],
    wave: 'triangle',
    ambientTone: 146.83,
  },
  cueva: {
    tempoMs: 560,
    chords: [
      [164.81, 196.0, 246.94],
      [146.83, 174.61, 220.0],
      [130.81, 164.81, 196.0],
      [146.83, 185.0, 220.0],
    ],
    melody: [329.63, 392.0, 349.23, 329.63, 293.66, 329.63, 246.94, 293.66],
    bass: [82.41, 73.42, 65.41, 73.42],
    wave: 'sine',
    ambientTone: 110.0,
  },
  combate: {
    tempoMs: 280,
    chords: [
      [220.0, 261.63, 329.63],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [220.0, 277.18, 329.63],
    ],
    melody: [440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 659.25],
    bass: [110.0, 123.47, 98.0, 110.0],
    wave: 'sawtooth',
    ambientTone: 110.0,
    percussive: true,
  },
  jefe: {
    tempoMs: 240,
    chords: [
      [196.0, 233.08, 293.66],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    melody: [392.0, 466.16, 523.25, 587.33, 659.25, 587.33, 523.25, 466.16],
    bass: [98.0, 110.0, 87.31, 98.0],
    wave: 'sawtooth',
    ambientTone: 98.0,
    percussive: true,
  },
  victoria: {
    tempoMs: 310,
    chords: [
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
      [329.63, 392.0, 493.88],
      [349.23, 440.0, 523.25],
    ],
    melody: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99],
    bass: [130.81, 146.83, 164.81, 174.61],
    wave: 'triangle',
    ambientTone: 261.63,
  },
  derrota: {
    tempoMs: 600,
    chords: [
      [196.0, 233.08, 293.66],
      [174.61, 207.65, 261.63],
      [146.83, 174.61, 220.0],
      [130.81, 164.81, 196.0],
    ],
    melody: [392.0, 349.23, 329.63, 293.66, 261.63, 293.66, 246.94, 220.0],
    bass: [98.0, 87.31, 73.42, 65.41],
    wave: 'sine',
    ambientTone: 110.0,
  },
  torneo: {
    tempoMs: 330,
    chords: [
      [293.66, 369.99, 440.0],
      [329.63, 415.3, 493.88],
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
    ],
    melody: [587.33, 739.99, 659.25, 587.33, 659.25, 783.99, 739.99, 587.33],
    bass: [146.83, 164.81, 130.81, 146.83],
    wave: 'triangle',
    ambientTone: 146.83,
    percussive: true,
  },
  festival: {
    tempoMs: 350,
    chords: [
      [261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33],
      [261.63, 329.63, 523.25],
    ],
    melody: [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25],
    bass: [130.81, 174.61, 196.0, 130.81],
    wave: 'triangle',
    ambientTone: 261.63,
  },
  epilogo: {
    tempoMs: 620,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 293.66],
      [196.0, 261.63, 329.63],
    ],
    melody: [523.25, 493.88, 440.0, 392.0, 440.0, 523.25, 587.33, 523.25],
    bass: [130.81, 110.0, 87.31, 98.0],
    wave: 'sine',
    ambientTone: 130.81,
  },
};

const AUDIO_DB_NAME = 'nicol-life-maker-audio-db';
const AUDIO_STORE = 'custom_tracks';

class AudioEngineService {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = {
    musicVolume: 0.28,
    ambientVolume: 0.32,
    sfxVolume: 0.55,
    muted: false,
    musicEnabled: true,
    ambientEnabled: true,
  };
  private currentAudioEl: HTMLAudioElement | null = null;
  private currentTheme: MusicThemeId = 'menu';
  private customTracks = new Map<string, CustomTrackRecord>();
  private sequencerTimer: number | null = null;
  private stepIndex = 0;
  private unlocked = false;
  private noiseBuffer: AudioBuffer | null = null;
  private listeners = new Set<(unlocked: boolean) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => {
        this.unlockAudio();
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public subscribeLockState(cb: (unlocked: boolean) => void): () => void {
    this.listeners.add(cb);
    cb(this.unlocked);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notifyLockListeners(): void {
    for (const cb of this.listeners) cb(this.unlocked);
  }

  public unlockAudio(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          this.notifyLockListeners();
          this.ensureMusicLoopRunning();
        })
        .catch(() => {});
    } else {
      if (!this.unlocked) {
        this.unlocked = true;
        this.notifyLockListeners();
      }
      this.ensureMusicLoopRunning();
    }
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = {
      musicVolume: next.musicVolume,
      ambientVolume: next.ambientVolume,
      sfxVolume: next.sfxVolume,
      muted: next.muted,
      musicEnabled: next.musicEnabled ?? true,
      ambientEnabled: next.ambientEnabled ?? true,
    };
    if (this.currentAudioEl) {
      this.currentAudioEl.volume =
        this.settings.muted || !this.settings.musicEnabled ? 0 : this.settings.musicVolume;
    }
    if (this.settings.muted || (!this.settings.musicEnabled && !this.settings.ambientEnabled)) {
      this.stopProceduralSequencer();
    } else if (this.unlocked) {
      this.ensureMusicLoopRunning();
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public getCurrentTheme(): MusicThemeId {
    return this.currentTheme;
  }

  public setTheme(theme: MusicThemeId): void {
    if (this.currentTheme === theme && (this.sequencerTimer !== null || this.currentAudioEl)) {
      return;
    }
    this.currentTheme = theme;
    this.stepIndex = 0;

    // Check if user imported a local MP3/WAV/OGG track for this theme
    const custom = this.customTracks.get(theme);
    if (custom) {
      this.stopProceduralSequencer();
      this.playCustomAudioElement(custom.dataUrl);
      return;
    }

    this.stopCustomAudioElement();
    if (this.unlocked) {
      this.restartProceduralSequencer();
    }
  }

  public playSceneMusic(scene: string): void {
    const mapped = (Object.keys(THEME_SPECS).includes(scene) ? scene : 'hogar') as MusicThemeId;
    this.setTheme(mapped);
  }

  private ensureMusicLoopRunning(): void {
    if (this.settings.muted) return;
    const custom = this.customTracks.get(this.currentTheme);
    if (custom && this.settings.musicEnabled) {
      if (!this.currentAudioEl) this.playCustomAudioElement(custom.dataUrl);
      return;
    }
    if (this.sequencerTimer === null && (this.settings.musicEnabled || this.settings.ambientEnabled)) {
      this.restartProceduralSequencer();
    }
  }

  private restartProceduralSequencer(): void {
    this.stopProceduralSequencer();
    if (typeof window === 'undefined') return;
    const spec = THEME_SPECS[this.currentTheme] ?? THEME_SPECS.hogar;
    this.triggerSequencerStep(spec);
    this.sequencerTimer = window.setInterval(() => {
      this.triggerSequencerStep(THEME_SPECS[this.currentTheme] ?? THEME_SPECS.hogar);
    }, spec.tempoMs);
  }

  private stopProceduralSequencer(): void {
    if (this.sequencerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  private triggerSequencerStep(spec: ThemeSpec): void {
    if (this.settings.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const step = this.stepIndex;
    this.stepIndex++;

    const beatSec = spec.tempoMs / 1000;
    const chordIdx = Math.floor(step / 4) % spec.chords.length;
    const chord = spec.chords[chordIdx];

    // Layer 1 & 2: Music (Warm chord pad + gentle bass + arpeggio/melody)
    if (this.settings.musicEnabled && this.settings.musicVolume > 0.01) {
      const vol = this.settings.musicVolume;

      // Chord pad + bass on beat 0 of every 4-step bar
      if (step % 4 === 0) {
        const bassFreq = spec.bass[chordIdx];
        this.playVoice(bassFreq, beatSec * 3.8, 'sine', vol * 0.14, 0.08, now);
        for (const freq of chord) {
          this.playVoice(freq, beatSec * 3.9, 'sine', vol * 0.055, 0.18, now);
        }
      }

      // Soft arpeggio note from active chord
      const arpFreq = chord[step % chord.length] * 2;
      this.playVoice(arpFreq, beatSec * 0.85, 'sine', vol * 0.045, 0.02, now);

      // Lead melody note on every step
      const melFreq = spec.melody[step % spec.melody.length];
      if (step % 2 === 0 || spec.percussive) {
        this.playVoice(melFreq, beatSec * 1.4, spec.wave, vol * 0.075, 0.03, now);
      }

      // Soft rhythmic pulse for combat/tournament themes
      if (spec.percussive && step % 2 === 0) {
        this.playVoice(step % 4 === 0 ? 110 : 165, 0.08, 'triangle', vol * 0.09, 0.005, now);
      }
    }

    // Layer 3: Contextual Ambient Bed (soft harmonic breeze/drone every 8 steps)
    if (this.settings.ambientEnabled && this.settings.ambientVolume > 0.01 && step % 8 === 0) {
      const ambVol = this.settings.ambientVolume * 0.045;
      this.playVoice(spec.ambientTone, beatSec * 7.6, 'sine', ambVol, 0.9, now);
      this.playVoice(spec.ambientTone * 1.5, beatSec * 7.2, 'sine', ambVol * 0.55, 1.1, now);
    }
  }

  private playVoice(
    freq: number,
    duration: number,
    wave: OscillatorType,
    peakGain: number,
    attackSec: number,
    startTime: number,
  ): void {
    if (!this.ctx || peakGain <= 0.0002) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(wave === 'sawtooth' ? 1400 : 2400, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(attackSec, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  public playSfx(type: SfxType): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.settings.sfxVolume * 0.22;
    masterGain.connect(ctx.destination);

    const playTone = (
      freq: number,
      duration: number,
      offset = 0,
      wave: OscillatorType = 'sine',
      gainScale = 1,
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.exponentialRampToValueAtTime(0.9 * gainScale, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + duration + 0.02);
    };

    switch (type) {
      case 'click':
        playTone(540, 0.055, 0, 'triangle', 0.65);
        break;
      case 'confirm':
        playTone(523.25, 0.09, 0, 'sine', 0.75);
        playTone(659.25, 0.13, 0.06, 'sine', 0.85);
        break;
      case 'cancel':
        playTone(392, 0.075, 0, 'triangle', 0.55);
        playTone(311, 0.1, 0.055, 'triangle', 0.5);
        break;
      case 'page':
        playTone(440, 0.045, 0, 'sine', 0.4);
        playTone(587.33, 0.065, 0.035, 'sine', 0.4);
        break;
      case 'coin':
        playTone(880, 0.08, 0, 'sine', 0.65);
        playTone(1174.66, 0.15, 0.065, 'sine', 0.8);
        break;
      case 'reward':
        playTone(523.25, 0.11, 0, 'triangle', 0.7);
        playTone(659.25, 0.11, 0.085, 'triangle', 0.75);
        playTone(783.99, 0.13, 0.17, 'triangle', 0.8);
        playTone(1046.5, 0.25, 0.26, 'sine', 0.85);
        break;
      case 'alert':
        playTone(320, 0.11, 0, 'sawtooth', 0.35);
        playTone(255, 0.14, 0.11, 'sawtooth', 0.35);
        break;
      case 'hit':
        playTone(190, 0.09, 0, 'sawtooth', 0.55);
        playTone(130, 0.11, 0.05, 'triangle', 0.5);
        break;
      case 'magic':
        playTone(659.25, 0.1, 0, 'sine', 0.65);
        playTone(880, 0.12, 0.06, 'triangle', 0.75);
        playTone(1318.5, 0.18, 0.13, 'sine', 0.8);
        break;
      case 'step':
        playTone(220, 0.035, 0, 'triangle', 0.25);
        break;
      case 'chest':
        playTone(440, 0.08, 0, 'triangle', 0.6);
        playTone(659.25, 0.1, 0.07, 'sine', 0.75);
        playTone(880, 0.14, 0.14, 'sine', 0.8);
        playTone(1174.66, 0.22, 0.22, 'sine', 0.85);
        break;
      case 'pickup':
        playTone(659.25, 0.07, 0, 'sine', 0.6);
        playTone(987.77, 0.12, 0.05, 'sine', 0.7);
        break;
      case 'defend':
        playTone(349.23, 0.08, 0, 'triangle', 0.65);
        playTone(523.25, 0.12, 0.05, 'triangle', 0.55);
        break;
      case 'detect':
        playTone(783.99, 0.07, 0, 'sawtooth', 0.4);
        playTone(1046.5, 0.11, 0.065, 'sawtooth', 0.45);
        break;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic subtle noise texture for crisp footsteps without harsh aliasing
    let seed = 0x9e3779b9;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Plays a tactile, terrain-calibrated footstep SFX synchronized with Nicol's walk spritesheet contact frames.
   * Alternates subtle pitch/timbre between left and right steps for natural cadence.
   */
  public playFootstep(surface: FootstepSurface, foot: FootstepFoot = 'left'): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const pitchMod = foot === 'left' ? 0.96 : 1.07;
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.settings.sfxVolume * 0.24;
    masterGain.connect(ctx.destination);

    // Surface acoustic profile: [filterFreq, filterQ, noiseDur, noiseGain, thudFreq, thudDur, thudGain, wave]
    const profiles: Record<
      FootstepSurface,
      {
        filterType: BiquadFilterType;
        filterFreq: number;
        filterQ: number;
        noiseDur: number;
        noiseGain: number;
        thudFreq: number;
        thudEndFreq: number;
        thudDur: number;
        thudGain: number;
        wave: OscillatorType;
        shimmerFreq?: number;
      }
    > = {
      grass: {
        filterType: 'bandpass',
        filterFreq: 1220,
        filterQ: 1.4,
        noiseDur: 0.062,
        noiseGain: 0.42,
        thudFreq: 118,
        thudEndFreq: 68,
        thudDur: 0.048,
        thudGain: 0.28,
        wave: 'sine',
      },
      dirt: {
        filterType: 'bandpass',
        filterFreq: 760,
        filterQ: 1.1,
        noiseDur: 0.068,
        noiseGain: 0.5,
        thudFreq: 142,
        thudEndFreq: 74,
        thudDur: 0.055,
        thudGain: 0.36,
        wave: 'triangle',
      },
      stone: {
        filterType: 'bandpass',
        filterFreq: 2050,
        filterQ: 2.2,
        noiseDur: 0.036,
        noiseGain: 0.34,
        thudFreq: 320,
        thudEndFreq: 140,
        thudDur: 0.038,
        thudGain: 0.38,
        wave: 'triangle',
      },
      sand: {
        filterType: 'bandpass',
        filterFreq: 1680,
        filterQ: 0.9,
        noiseDur: 0.085,
        noiseGain: 0.54,
        thudFreq: 108,
        thudEndFreq: 62,
        thudDur: 0.055,
        thudGain: 0.22,
        wave: 'sine',
      },
      snow: {
        filterType: 'bandpass',
        filterFreq: 2550,
        filterQ: 1.3,
        noiseDur: 0.078,
        noiseGain: 0.52,
        thudFreq: 155,
        thudEndFreq: 86,
        thudDur: 0.05,
        thudGain: 0.24,
        wave: 'sine',
      },
      wood: {
        filterType: 'bandpass',
        filterFreq: 980,
        filterQ: 2.6,
        noiseDur: 0.042,
        noiseGain: 0.26,
        thudFreq: 255,
        thudEndFreq: 130,
        thudDur: 0.065,
        thudGain: 0.44,
        wave: 'triangle',
      },
      magic: {
        filterType: 'bandpass',
        filterFreq: 1850,
        filterQ: 1.8,
        noiseDur: 0.045,
        noiseGain: 0.28,
        thudFreq: 270,
        thudEndFreq: 145,
        thudDur: 0.045,
        thudGain: 0.3,
        wave: 'sine',
        shimmerFreq: 880,
      },
    };

    const p = profiles[surface] ?? profiles.dirt;

    // 1. Filtered noise scuff / rustle / crunch
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = p.filterType;
    filter.frequency.setValueAtTime(p.filterFreq * pitchMod, now);
    filter.Q.setValueAtTime(p.filterQ, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.exponentialRampToValueAtTime(p.noiseGain, now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + p.noiseDur);

    noiseSrc.connect(filter);
    filter.connect(nGain);
    nGain.connect(masterGain);
    noiseSrc.start(now);
    noiseSrc.stop(now + p.noiseDur + 0.015);

    // 2. Soft low-end heel thud / wooden knock / stone tap
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(p.thudFreq * pitchMod, now);
    osc.frequency.exponentialRampToValueAtTime(p.thudEndFreq * pitchMod, now + p.thudDur);

    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.exponentialRampToValueAtTime(p.thudGain, now + 0.006);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + p.thudDur);

    osc.connect(oGain);
    oGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + p.thudDur + 0.015);

    // 3. Optional crystalline overtone on portal/exit tiles
    if (p.shimmerFreq) {
      const shimmer = ctx.createOscillator();
      const sGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(p.shimmerFreq * pitchMod, now);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.exponentialRampToValueAtTime(0.14, now + 0.01);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      shimmer.connect(sGain);
      sGain.connect(masterGain);
      shimmer.start(now);
      shimmer.stop(now + 0.11);
    }
  }

  public stopAmbientPad(): void {
    this.stopProceduralSequencer();
  }

  private playCustomAudioElement(dataUrl: string): void {
    this.stopCustomAudioElement();
    if (typeof Audio === 'undefined') return;
    const audio = new Audio(dataUrl);
    audio.loop = true;
    audio.volume = this.settings.muted || !this.settings.musicEnabled ? 0 : this.settings.musicVolume;
    audio.play().catch(() => {});
    this.currentAudioEl = audio;
  }

  private stopCustomAudioElement(): void {
    if (this.currentAudioEl) {
      this.currentAudioEl.pause();
      this.currentAudioEl.src = '';
      this.currentAudioEl = null;
    }
  }

  public stopMusic(): void {
    this.stopCustomAudioElement();
    this.stopProceduralSequencer();
  }

  private openAudioDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(AUDIO_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(AUDIO_STORE)) {
            db.createObjectStore(AUDIO_STORE, { keyPath: 'scene' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  public async loadCustomTracks(): Promise<CustomTrackRecord[]> {
    const db = await this.openAudioDb();
    if (!db) return Array.from(this.customTracks.values());
    const rows = await new Promise<CustomTrackRecord[]>((resolve) => {
      try {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).getAll();
        req.onsuccess = () => resolve((req.result as CustomTrackRecord[]) ?? []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    this.customTracks.clear();
    for (const r of rows) this.customTracks.set(r.scene, r);
    return rows;
  }

  public async importTrackForScene(scene: string, file: File): Promise<CustomTrackRecord> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo de audio.'));
      reader.readAsDataURL(file);
    });
    const record: CustomTrackRecord = {
      scene,
      fileName: file.name,
      dataUrl,
      importedAt: new Date().toISOString(),
    };
    this.customTracks.set(scene, record);
    const db = await this.openAudioDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(AUDIO_STORE, 'readwrite');
          tx.objectStore(AUDIO_STORE).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    if (this.currentTheme === scene) {
      this.setTheme(scene as MusicThemeId);
    }
    return record;
  }

  public async removeTrackForScene(scene: string): Promise<void> {
    this.customTracks.delete(scene);
    const db = await this.openAudioDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(AUDIO_STORE, 'readwrite');
          tx.objectStore(AUDIO_STORE).delete(scene);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    if (this.currentTheme === scene) {
      this.stopCustomAudioElement();
      if (this.unlocked) this.restartProceduralSequencer();
    }
  }
}

export const audioService = new AudioEngineService();
