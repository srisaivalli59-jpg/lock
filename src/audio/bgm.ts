/**
 * Procedural Nostalgic Notebook Soundtrack (Web Audio API — zero external audio files)
 * - Warm lo-fi electric piano / Rhodes chords + woody marimba plucks + soft desk pulse
 * - Dynamic mood & tempo adaptation: Title/Lobby (~85 BPM), Classic (~100 BPM), Rush (~122 BPM)
 * - Automatic brief volume ducking on LOCK!, FAKE LOCK!, Table Shake, and win fanfares
 * - Strictly gesture-gated (zero browser autoplay console warnings)
 * - Auto-pauses on game Pause or document visibilitychange, and disconnects all nodes cleanly
 */

import { getSharedAudioContext, getSharedNoiseBuffer } from './webAudio';

export type BgmMood = 'title' | 'classic' | 'rush';

export interface BgmMoodConfig {
  mood: BgmMood;
  bpm: number;
  filterHz: number;
  baseVolume: number;
  swingRatio: number;
}

export interface DuckProfile {
  targetGain: number;
  attackSec: number;
  holdSec: number;
  releaseSec: number;
}

const MUSIC_ENABLED_STORAGE_KEY = 'lock_music_enabled_v1';

export const BGM_MOOD_CONFIGS: Record<BgmMood, BgmMoodConfig> = {
  title: {
    mood: 'title',
    bpm: 85,
    filterHz: 1300,
    baseVolume: 0.125,
    swingRatio: 0.54,
  },
  classic: {
    mood: 'classic',
    bpm: 100,
    filterHz: 1650,
    baseVolume: 0.13,
    swingRatio: 0.52,
  },
  rush: {
    mood: 'rush',
    bpm: 122,
    filterHz: 2150,
    baseVolume: 0.135,
    swingRatio: 0.5,
  },
};

export function getBgmMoodConfig(mood: BgmMood): BgmMoodConfig {
  return BGM_MOOD_CONFIGS[mood];
}

export function resolveBgmMood(params: {
  screen: 'title' | 'local_playing' | 'online_lobby' | 'online_playing';
  passingMode?: 'classic' | 'rush';
  phase?: 'lobby' | 'playing' | 'slap_open' | 'round_end' | 'match_end';
}): BgmMood {
  if (params.screen === 'title' || params.screen === 'online_lobby') {
    return 'title';
  }
  if (params.phase === 'lobby') {
    return 'title';
  }
  return params.passingMode === 'rush' ? 'rush' : 'classic';
}

export function getDuckProfile(intensity: 'soft' | 'strong'): DuckProfile {
  if (intensity === 'strong') {
    return { targetGain: 0.2, attackSec: 0.035, holdSec: 0.52, releaseSec: 0.62 };
  }
  return { targetGain: 0.4, attackSec: 0.04, holdSec: 0.28, releaseSec: 0.42 };
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 4-bar cozy notebook chord progression (Fmaj7 -> Dm9 -> Bbmaj7 -> C9sus4)
const CHORD_PROGRESSION: ReadonlyArray<ReadonlyArray<number>> = [
  [53, 57, 60, 64], // Fmaj7 (F3, A3, C4, E4)
  [50, 57, 60, 64], // Dm9   (D3, A3, C4, E4)
  [46, 53, 57, 62], // Bbmaj7(Bb2, F3, A3, D4)
  [48, 55, 58, 62], // C9sus4(C3, G3, Bb3, D4)
];

const BASS_ROOTS: readonly number[] = [41, 38, 34, 36]; // F2, D2, Bb1, C2

// 32 eighth-note steps (4 bars x 8 eighth-notes) — null means rest
const MELODY_PATTERNS: Record<BgmMood, ReadonlyArray<number | null>> = {
  // Relaxed study-desk kalimba/marimba droplets
  title: [
    69, null, null, 72, null, null, 67, null,
    65, null, null, 69, null, 72, null, null,
    74, null, null, 72, null, null, 69, null,
    67, null, 69, null, 64, null, null, null,
  ],
  // Playful clockwise classroom bounce
  classic: [
    69, null, 72, null, 74, null, 72, 69,
    65, null, 69, null, 72, null, 69, null,
    70, null, 74, null, 77, null, 74, 72,
    69, null, 67, null, 64, null, 67, null,
  ],
  // Energetic Rush syncopated marimba pulse
  rush: [
    72, null, 74, 72, 69, null, 72, 76,
    74, null, 72, 69, 65, null, 69, 72,
    74, null, 77, 74, 70, null, 74, 72,
    76, 74, 72, null, 67, 69, 72, null,
  ],
};

function loadMusicEnabledPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(MUSIC_ENABLED_STORAGE_KEY);
    if (saved === null) return true;
    return saved === 'true';
  } catch {
    return true;
  }
}

class LockBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeSources = new Set<AudioScheduledSourceNode>();
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;

  private unlocked = false;
  private enabled: boolean = loadMusicEnabledPref();
  private masterMuted = false;
  private paused = false;
  private tabHidden = false;
  private mood: BgmMood = 'title';

  private stepIndex = 0;
  private nextStepTime = 0;
  private visibilityBound = false;

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.tabHidden = document.hidden;
    this.syncPlaybackState();
  };

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getMood(): BgmMood {
    return this.mood;
  }

  public isPlaying(): boolean {
    return this.schedulerTimer !== null && this.shouldPlay();
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.syncPlaybackState();
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.syncPlaybackState();
  }

  public setMood(nextMood: BgmMood): void {
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    if (this.ctx && this.busFilter && this.masterGain && this.shouldPlay()) {
      const cfg = getBgmMoodConfig(nextMood);
      const now = this.ctx.currentTime;
      try {
        this.busFilter.frequency.setTargetAtTime(cfg.filterHz, now, 0.25);
        this.masterGain.gain.setTargetAtTime(cfg.baseVolume, now, 0.2);
      } catch {
        // Ignore teardown race
      }
    }
  }

  public toggleEnabled(): boolean {
    this.enabled = !this.enabled;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MUSIC_ENABLED_STORAGE_KEY, String(this.enabled));
      }
    } catch {
      // Ignore storage quota errors
    }
    this.syncPlaybackState();
    return this.enabled;
  }

  /**
   * Call ONLY from a user gesture (pointerdown, keydown, click).
   * Lazily initializes AudioContext and begins playback if enabled & unmuted.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.unlocked = true;

    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.tabHidden = document.hidden;
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = true;
    }

    if (!this.shouldPlay()) return;
    this.ensureGraph();
    this.syncPlaybackState();
  }

  /**
   * Smoothly dips BGM volume when an impactful SFX triggers (LOCK!, FAKE LOCK!, Table Shake, Win).
   */
  public duck(intensity: 'soft' | 'strong' = 'soft'): void {
    if (!this.ctx || !this.duckGain || !this.shouldPlay()) return;
    const { targetGain, attackSec, holdSec, releaseSec } = getDuckProfile(intensity);
    try {
      const now = this.ctx.currentTime;
      const param = this.duckGain.gain;
      param.cancelScheduledValues(now);
      param.setValueAtTime(Math.max(0.05, param.value), now);
      param.linearRampToValueAtTime(targetGain, now + attackSec);
      param.setValueAtTime(targetGain, now + attackSec + holdSec);
      param.linearRampToValueAtTime(1.0, now + attackSec + holdSec + releaseSec);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Cleanly stops scheduler, disconnects all audio nodes, and removes global listeners.
   */
  public dispose(): void {
    this.stopScheduler();
    this.stopAllActiveSources();

    if (this.visibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = false;
    }

    try {
      this.busFilter?.disconnect();
      this.duckGain?.disconnect();
      this.masterGain?.disconnect();
    } catch {
      // Safe fallback
    }

    this.busFilter = null;
    this.duckGain = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.ctx = null;
  }

  private shouldPlay(): boolean {
    return this.unlocked && this.enabled && !this.masterMuted && !this.paused && !this.tabHidden;
  }

  private ensureGraph(): boolean {
    if (typeof window === 'undefined' || !this.unlocked) return false;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const shared = getSharedAudioContext(false);
        if (!shared) return false;
        this.ctx = shared;
      }

      if (!this.masterGain || !this.duckGain || !this.busFilter) {
        const cfg = getBgmMoodConfig(this.mood);

        this.busFilter = this.ctx.createBiquadFilter();
        this.busFilter.type = 'lowpass';
        this.busFilter.frequency.value = cfg.filterHz;
        this.busFilter.Q.value = 0.7;

        this.duckGain = this.ctx.createGain();
        this.duckGain.gain.value = 1.0;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.0001;

        this.busFilter.connect(this.duckGain);
        this.duckGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (!this.noiseBuffer) {
        this.noiseBuffer = getSharedNoiseBuffer(this.ctx);
      }

      return true;
    } catch {
      return false;
    }
  }

  private syncPlaybackState(): void {
    if (this.shouldPlay()) {
      if (!this.ensureGraph() || !this.ctx || !this.masterGain || !this.busFilter) return;
      try {
        if (this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
        const cfg = getBgmMoodConfig(this.mood);
        const now = this.ctx.currentTime;
        this.busFilter.frequency.setTargetAtTime(cfg.filterHz, now, 0.12);
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(cfg.baseVolume, now + 0.18);
      } catch {
        // Safe fallback
      }
      this.startScheduler();
    } else {
      this.stopScheduler();
      if (this.ctx && this.masterGain) {
        try {
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
          this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        } catch {
          // Safe fallback
        }
      }
      this.stopAllActiveSources();
    }
  }

  private startScheduler(): void {
    if (this.schedulerTimer !== null || !this.ctx) return;
    // Reset nextStepTime cleanly from current audio clock so Pause/Resume never causes drift bursts
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.schedulerTimer = setInterval(() => this.schedulerTick(), 40);
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private stopAllActiveSources(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already ended
      }
    }
    this.activeSources.clear();
  }

  private trackSource(src: AudioScheduledSourceNode): void {
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.busFilter || !this.shouldPlay()) {
      this.stopScheduler();
      return;
    }
    if (this.ctx.state === 'suspended') return;

    const lookaheadSec = 0.12;
    const now = this.ctx.currentTime;

    // Guard against stale clock jumps (e.g. OS sleep)
    if (this.nextStepTime < now - 0.25) {
      this.nextStepTime = now + 0.04;
    }

    while (this.nextStepTime < now + lookaheadSec) {
      this.scheduleStep(this.stepIndex, this.nextStepTime);
      const cfg = getBgmMoodConfig(this.mood);
      const quarterSec = 60 / cfg.bpm;
      const isEvenStep = this.stepIndex % 2 === 0;
      const eighthSec = isEvenStep
        ? quarterSec * cfg.swingRatio
        : quarterSec * (1 - cfg.swingRatio);
      this.nextStepTime += eighthSec;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.busFilter) return;
    const bar = Math.floor(step / 8); // 0..3
    const stepInBar = step % 8; // 0..7 (eighth notes)
    const chord = CHORD_PROGRESSION[bar];
    const bassMidi = BASS_ROOTS[bar];
    const cfg = getBgmMoodConfig(this.mood);
    const beatSec = 60 / cfg.bpm;

    // 1. Warm Lo-Fi Electric Piano Chord on beat 1 (and gentle syncopation in Classic/Rush)
    if (stepInBar === 0) {
      const chordDur = this.mood === 'title' ? beatSec * 3.6 : beatSec * 2.4;
      this.playElectricPianoChord(chord, time, chordDur, 0.24);
    } else if (this.mood === 'classic' && stepInBar === 5) {
      this.playElectricPianoChord(chord.slice(1), time, beatSec * 1.1, 0.14);
    } else if (this.mood === 'rush' && stepInBar === 4) {
      this.playElectricPianoChord(chord.slice(1), time, beatSec * 1.3, 0.18);
    }

    // 2. Soft Warm Bass Foundation
    if (this.mood === 'title') {
      if (stepInBar === 0 || stepInBar === 4) {
        this.playWarmBass(bassMidi, time, beatSec * 1.5, 0.32);
      }
    } else if (this.mood === 'classic') {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
        this.playWarmBass(stepInBar === 3 ? bassMidi + 7 : bassMidi, time, beatSec * 0.75, 0.34);
      }
    } else {
      // Rush: energetic driving pulse
      if (stepInBar % 2 === 0) {
        const note = stepInBar === 6 ? bassMidi + 7 : bassMidi;
        this.playWarmBass(note, time, beatSec * 0.42, 0.38);
      }
    }

    // 3. Woody Marimba / Kalimba Motif
    const melodyMidi = MELODY_PATTERNS[this.mood][step];
    if (melodyMidi !== null) {
      const marimbaVol = this.mood === 'rush' ? 0.24 : 0.21;
      this.playMarimbaNote(melodyMidi, time, marimbaVol);
    }

    // 4. Soft Non-Intrusive Classroom Desk Pulse (paper-brush shaker / muted pencil-rim click)
    if (this.mood === 'title') {
      if (stepInBar === 2 || stepInBar === 6) {
        this.playSoftPulse(time, false, 0.08);
      }
    } else if (this.mood === 'classic') {
      if (stepInBar === 2 || stepInBar === 6) {
        this.playSoftPulse(time, true, 0.13);
      } else if (stepInBar % 2 === 1) {
        this.playSoftPulse(time, false, 0.06);
      }
    } else {
      // Rush: crisp rhythmic energy
      if (stepInBar % 2 === 0) {
        this.playSoftPulse(time, stepInBar === 2 || stepInBar === 6, 0.15);
      } else {
        this.playSoftPulse(time, false, 0.085);
      }
    }
  }

  private playElectricPianoChord(
    midiNotes: ReadonlyArray<number>,
    time: number,
    durationSec: number,
    volume: number
  ): void {
    if (!this.ctx || !this.busFilter) return;
    const perNoteVol = volume / Math.max(1, midiNotes.length);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      // Tiny lo-fi detune (+/- 3 cents) for cozy warmth
      osc.frequency.setValueAtTime(midiToHz(midiNotes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 2.5, time);

      const strumOffset = i * 0.012;
      const start = time + strumOffset;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(perNoteVol, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, perNoteVol * 0.35), start + durationSec * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

      osc.connect(gain);
      gain.connect(this.busFilter);
      this.trackSource(osc);
      osc.start(start);
      osc.stop(start + durationSec + 0.03);
    }
  }

  private playWarmBass(midi: number, time: number, durationSec: number, volume: number): void {
    if (!this.ctx || !this.busFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    osc.connect(gain);
    gain.connect(this.busFilter);
    this.trackSource(osc);
    osc.start(time);
    osc.stop(time + durationSec + 0.02);
  }

  private playMarimbaNote(midi: number, time: number, volume: number): void {
    if (!this.ctx || !this.busFilter) return;
    const hz = midiToHz(midi);

    // Fundamental woody body
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.busFilter);
    this.trackSource(osc);
    osc.start(time);
    osc.stop(time + 0.26);

    // Subtle 4th-harmonic marimba mallet knock (ultra short)
    const mallet = this.ctx.createOscillator();
    const malletGain = this.ctx.createGain();
    mallet.type = 'triangle';
    mallet.frequency.setValueAtTime(hz * 3.98, time);

    malletGain.gain.setValueAtTime(0.0001, time);
    malletGain.gain.linearRampToValueAtTime(volume * 0.22, time + 0.002);
    malletGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);

    mallet.connect(malletGain);
    malletGain.connect(this.busFilter);
    this.trackSource(mallet);
    mallet.start(time);
    mallet.stop(time + 0.04);
  }

  private playSoftPulse(time: number, accentWood: boolean, volume: number): void {
    if (!this.ctx || !this.busFilter) return;

    if (accentWood) {
      // Muted classroom woodblock / pencil tap pulse
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.mood === 'rush' ? 540 : 440, time);
      osc.frequency.exponentialRampToValueAtTime(220, time + 0.035);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);

      osc.connect(gain);
      gain.connect(this.busFilter);
      this.trackSource(osc);
      osc.start(time);
      osc.stop(time + 0.05);
      return;
    }

    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3200, time);
    hp.Q.setValueAtTime(1.6, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.busFilter);
    this.trackSource(src);
    src.start(time);
    src.stop(time + 0.048);
  }
}

export const bgmEngine = new LockBgmEngine();
