/**
 * Procedural Web Audio + ZzFX-Inspired Sound Engine + Safe Haptics (Zero External Audio Files)
 * Strictly unlocks on the first real user gesture so browsers NEVER log autoplay
 * or navigator.vibrate intervention warnings/errors.
 */

import { bgmEngine } from './bgm';
import {
  getSharedAudioContext,
  getSharedNoiseBuffer,
  triggerSafeHaptic,
  unlockSharedAudio,
} from './webAudio';

type ZzfxParams = [
  volume?: number,
  randomness?: number,
  frequency?: number,
  attack?: number,
  sustain?: number,
  release?: number,
  shape?: number,
  shapeCurve?: number,
  slide?: number,
  deltaSlide?: number,
  pitchJump?: number,
  pitchJumpTime?: number,
  repeatTime?: number,
  noise?: number,
  modulation?: number,
  bitCrush?: number,
  delay?: number,
  sustainVolume?: number,
  decay?: number,
  tremolo?: number,
];

class LockSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private unlocked: boolean = false;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    try {
      const saved =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('lock_sound_muted')
          : null;
      this.muted = saved === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('lock_sound_muted', String(this.muted));
    } catch {
      // Ignore storage errors
    }
    return this.muted;
  }

  /**
   * Call ONLY from a user gesture (pointerdown, keydown, button click).
   * Safely creates/resumes the AudioContext without triggering browser autoplay warnings.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    const ctx = unlockSharedAudio();
    if (ctx) {
      this.ctx = ctx;
      this.noiseBuffer = getSharedNoiseBuffer(ctx);
    }
  }

  public vibrate(pattern: number | number[]): void {
    if (this.muted || !this.unlocked) return;
    triggerSafeHaptic(pattern, this.muted);
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.unlocked
      ? unlockSharedAudio() ?? getSharedAudioContext(false)
      : getSharedAudioContext(true);
    if (!ctx) return null;
    this.ctx = ctx;
    if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
      this.noiseBuffer = getSharedNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return null;
    }
    return ctx;
  }

  /**
   * Compact ZzFX procedural waveform synthesizer rendered into an AudioBuffer.
   * Gives tactile retro-arcade desk/paper/stamp character with zero external audio assets.
   */
  private playZzfx(params: ZzfxParams): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const [
        volume = 0.25,
        randomness = 0.04,
        frequency = 220,
        attack = 0,
        sustain = 0,
        release = 0.1,
        shape = 0,
        shapeCurve = 1,
        slide = 0,
        deltaSlide = 0,
        pitchJump = 0,
        pitchJumpTime = 0,
        repeatTime = 0,
        noise = 0,
        modulation = 0,
        bitCrush = 0,
        delay = 0,
        sustainVolume = 1,
        decay = 0,
        tremolo = 0,
      ] = params;

      const sampleRate = ctx.sampleRate;
      const PI2 = Math.PI * 2;
      const sign = (v: number) => (v > 0 ? 1 : -1);

      let startSlide = (slide * 500 * PI2) / sampleRate / sampleRate;
      const startDeltaSlide = (deltaSlide * 500 * PI2) / sampleRate / sampleRate / sampleRate;
      let startFreq =
        (frequency * (1 + randomness * 2 * Math.random() - randomness) * PI2) / sampleRate;
      const jumpFreq = (pitchJump * PI2) / sampleRate;
      const jumpTimeSamples = Math.round(pitchJumpTime * sampleRate);
      const repeatSamples = Math.round(repeatTime * sampleRate);

      const att = Math.max(1, Math.round(attack * sampleRate));
      const dec = Math.round(decay * sampleRate);
      const sus = Math.round(sustain * sampleRate);
      const rel = Math.max(1, Math.round(release * sampleRate));
      const del = Math.round(delay * sampleRate);
      const totalLength = Math.min(sampleRate * 1.2, att + dec + sus + rel + del);

      const buffer = ctx.createBuffer(1, totalLength, sampleRate);
      const samples = buffer.getChannelData(0);

      let t = 0;
      let tm = 0;
      let r = 0;
      let j = 1;
      let c = 0;
      let s = 0;
      let f = startFreq;

      for (let i = 0; i < totalLength; i++) {
        if (++c > bitCrush * 100) {
          c = 0;
          s = t * f * Math.cos(tm * ((modulation * PI2) / sampleRate));
          s =
            shape === 0
              ? Math.sin(s)
              : shape === 1
                ? Math.sin(s) > 0
                  ? 1
                  : -1
                : shape === 2
                  ? ((s / PI2) % 1) * 2 - 1
                  : Math.abs(((s / PI2) % 1) * 4 - 2) - 1;

          s = (shapeCurve ? sign(s) * Math.abs(s) ** shapeCurve : s) * volume;
          if (noise) {
            s += (Math.random() * 2 - 1) * noise * volume;
          }
        }

        // Envelope
        let env = 1;
        if (i < att) {
          env = i / att;
        } else if (i < att + dec) {
          env = 1 - ((i - att) / Math.max(1, dec)) * (1 - sustainVolume);
        } else if (i < att + dec + sus) {
          env = sustainVolume;
        } else if (i < totalLength - del) {
          env =
            ((totalLength - i - del) / Math.max(1, rel)) * sustainVolume;
        } else {
          env = 0;
        }

        if (tremolo) {
          env *= 1 - tremolo / 2 + (tremolo / 2) * Math.sin((i * PI2 * 8) / sampleRate);
        }

        const dry = s * env;
        const echo = del && i >= del ? samples[i - del] * 0.35 : 0;
        samples[i] = Math.max(-0.9, Math.min(0.9, dry + echo));

        f += startSlide;
        startSlide += startDeltaSlide;
        t += 1;
        tm += 1;

        if (j && jumpTimeSamples && ++r > jumpTimeSamples) {
          f += jumpFreq;
          startFreq += jumpFreq;
          j = 0;
        }
        if (repeatSamples && !(++r % repeatSamples)) {
          f = startFreq;
          j = 1;
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(ctx.currentTime);
    } catch {
      // Never throw audio synthesis errors
    }
  }

  /** 1. Paper flip / chit pass (crisp filtered paper snap with ±8% pitch variation) */
  public playPaperFlip(): void {
    this.vibrate(12);
    const ctx = this.getReadyContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      const now = ctx.currentTime;
      const pitchMult = 0.92 + Math.random() * 0.16;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.setValueAtTime(pitchMult, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime((1650 + Math.random() * 380) * pitchMult, now);
      filter.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.11);
    } catch {
      // Safe fallback
    }
  }

  /** 2. Pencil tap / card select (soft dry wooden ZzFX click) */
  public playPencilTap(): void {
    this.vibrate(8);
    this.playZzfx([0.15, 0.08, 680, 0.002, 0.006, 0.032, 3, 1.1, -18]);
  }

  /**
   * 2b. Soft crisp paper-tick (~25ms filtered noise + muted wood pop)
   * for mode tabs, Topic Hub cards, Passing Style, Bot Speed, Match Length, and themes.
   */
  public playUiPaperTick(): void {
    this.vibrate(8);
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Muted warm wood pop (~24ms)
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540 + Math.random() * 45, now);
      osc.frequency.exponentialRampToValueAtTime(245, now + 0.024);

      const woodGain = ctx.createGain();
      woodGain.gain.setValueAtTime(0.0001, now);
      woodGain.gain.linearRampToValueAtTime(0.095, now + 0.0025);
      woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

      osc.connect(woodGain);
      woodGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);

      // Soft ~25ms filtered paper tick
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2350 + Math.random() * 220, now);
        bp.Q.setValueAtTime(1.8, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.075, now + 0.002);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.03);
      }
    } catch {
      // Safe fallback
    }
  }

  /**
   * 2c. Slightly deeper tactile press-click for primary CTAs (PLAY VS. BOTS, + Custom Topic).
   */
  public playCtaClick(): void {
    this.vibrate(8);
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Warm deeper mechanical notebook press body
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(132, now + 0.042);

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(0.16, now + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);

      // Crisp paper snap overtone
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750, now);
        bp.Q.setValueAtTime(1.5, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.11, now + 0.003);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.036);
      }
    } catch {
      // Safe fallback
    }
  }

  /** 3. Heavy desk slap for LOCK! (punchy low-frequency desk thump + crisp palm snap with ±8% pitch variation) */
  public playDeskSlap(): void {
    this.vibrate([35, 20, 45]);
    bgmEngine.duck('strong');
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const pitchMult = 0.92 + Math.random() * 0.16;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160 * pitchMult, now);
      osc.frequency.exponentialRampToValueAtTime(42 * pitchMult, now + 0.14);

      const thumpGain = ctx.createGain();
      thumpGain.gain.setValueAtTime(0.54, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);

      if (this.noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        snap.playbackRate.setValueAtTime(pitchMult, now);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1450 * pitchMult, now);
        bp.Q.setValueAtTime(0.9, now);

        const snapGain = ctx.createGain();
        snapGain.gain.setValueAtTime(0.4, now);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

        snap.connect(bp);
        bp.connect(snapGain);
        snapGain.connect(ctx.destination);
        snap.start(now);
        snap.stop(now + 0.075);
      }
    } catch {
      // Safe fallback
    }
  }

  /** 3b. Heavy notebook cover flip whoosh for intro Scene 1 */
  public playNotebookFlip(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.noiseBuffer) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.28);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.3);
    } catch {
      // Safe fallback
    }
  }

  /** 3c. Layered cinematic THAP! desk-slap impact + ZzFX ink-stamp punch */
  public playCinematicSlap(): void {
    this.playDeskSlap();
    this.playZzfx([0.2, 0.04, 118, 0.002, 0.025, 0.11, 1, 1.3, -12, 0, 0, 0, 0, 0.28]);
  }

  /** 4. Fake-out bluff swoosh (quick pitch-bent paper rustle) */
  public playBluffSwoosh(): void {
    this.vibrate(22);
    bgmEngine.duck('soft');
    const ctx = this.getReadyContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(700, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(550, now + 0.24);
      filter.Q.setValueAtTime(2.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.26);
    } catch {
      // Safe fallback
    }
  }

  /** 4b. Bluff backfire buzz when nobody falls for FAKE LOCK! within 550ms */
  public playBluffBackfireBuzz(): void {
    this.vibrate([30, 20, 40]);
    bgmEngine.duck('soft');
    this.playZzfx([0.19, 0.05, 195, 0.004, 0.06, 0.13, 2, 1.1, -6.5, 0, -45, 0.04, 0, 0.14]);
  }

  /** 5. Red-stamp penalty buzz for FALSE LOCK / BAITED (punchy ZzFX rubber-stamp buzz with ±8% pitch variation) */
  public playPenaltyBuzz(): void {
    this.vibrate([50, 30, 50]);
    bgmEngine.duck('soft');
    this.playZzfx([0.22, 0.08, 138, 0.005, 0.09, 0.17, 2, 1.2, -2.5, 0, 0, 0, 0, 0.2]);
  }

  /** 6. Stopwatch beat tick (crisp wooden ZzFX tick during Fast Simultaneous Rush) */
  public playStopwatchTick(urgent = false): void {
    this.playZzfx([
      urgent ? 0.15 : 0.09,
      0.04,
      urgent ? 1040 : 760,
      0.001,
      0.005,
      0.024,
      0,
      1,
      urgent ? -26 : -14,
    ]);
  }

  /** 6b. Sudden Speed-Up bell chime at 25s round duration */
  public playSuddenSpeedUpChime(): void {
    this.vibrate([18, 25, 18]);
    this.playZzfx([0.18, 0.03, 660, 0.002, 0.04, 0.16, 0, 1.1, 4, 0, 220, 0.05]);
  }

  /** 7. Round win fanfare (upbeat ZzFX notebook bell arpeggio) */
  public playWinFanfare(): void {
    this.vibrate([25, 30, 25, 30, 55]);
    bgmEngine.duck('strong');
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.085;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(idx === 3 ? 0.22 : 0.17, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch {
      // Safe fallback
    }
  }
}

export const soundEngine = new LockSoundEngine();
