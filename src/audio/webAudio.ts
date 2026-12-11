/**
 * Shared Lazy Web Audio Context & Global Passive Unlock Helper
 * - Maintains ONE shared AudioContext & white-noise buffer across Intro, SFX, and BGM
 * - Safely unlocks/resumes on the first pointerdown, touchstart, or keydown (capture + passive)
 *   without ever preventing default events or skipping the intro
 * - Strictly fail-safe if browser autoplay policies block/suspend AudioContext
 */

type UnlockListener = (ctx: AudioContext) => void;

let sharedCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
let unlockedByGesture = false;
let globalListenersBound = false;
const unlockListeners = new Set<UnlockListener>();

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return ctor ?? null;
}

export function hasUserActivation(): boolean {
  if (typeof navigator === 'undefined') return false;
  const activation = (
    navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }
  ).userActivation;
  if (!activation) return true;
  return Boolean(activation.hasBeenActive);
}

/**
 * Returns the single shared AudioContext, lazily creating it if permitted.
 * Pass `requireGesture = false` only when attempting autoplay-permitted boot playback.
 */
export function getSharedAudioContext(requireGesture = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (requireGesture && !unlockedByGesture && !hasUserActivation()) {
    return null;
  }

  try {
    if (!sharedCtx || sharedCtx.state === 'closed') {
      const AudioCtx = getAudioContextConstructor();
      if (!AudioCtx) return null;
      sharedCtx = new AudioCtx();
      sharedNoiseBuffer = null;
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Returns a cached 0.5s mono white-noise AudioBuffer on the shared context.
 */
export function getSharedNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  try {
    if (!sharedNoiseBuffer || sharedNoiseBuffer.sampleRate !== ctx.sampleRate) {
      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      sharedNoiseBuffer = buffer;
    }
    return sharedNoiseBuffer;
  } catch {
    return null;
  }
}

function notifyUnlockListeners(ctx: AudioContext): void {
  if (ctx.state !== 'running') return;
  for (const listener of Array.from(unlockListeners)) {
    try {
      listener(ctx);
    } catch {
      // Never allow listener errors to break global audio unlock
    }
  }
}

/**
 * Unlocks and resumes the shared AudioContext from any user gesture.
 * Safe to call repeatedly; never throws.
 */
export function unlockSharedAudio(): AudioContext | null {
  unlockedByGesture = true;
  const ctx = getSharedAudioContext(false);
  if (!ctx) return null;

  try {
    if (ctx.state === 'running') {
      notifyUnlockListeners(ctx);
    } else if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            notifyUnlockListeners(ctx);
          }
        })
        .catch(() => {
          // Silently ignore blocked resume
        });
    }
  } catch {
    // Ignore restricted environments
  }

  return ctx;
}

export function isSharedAudioUnlocked(): boolean {
  return unlockedByGesture || (sharedCtx !== null && sharedCtx.state === 'running');
}

/**
 * Subscribe to the shared AudioContext becoming running (e.g., if a user taps mid-intro).
 * Returns an unsubscribe function.
 */
export function onSharedAudioRunning(listener: UnlockListener): () => void {
  unlockListeners.add(listener);
  return () => {
    unlockListeners.delete(listener);
  };
}

/**
 * Installs passive capturing global unlock listeners once on `window` for
 * `pointerdown`, `touchstart`, and `keydown`. Never blocks or skips the intro.
 */
export function installGlobalAudioUnlock(onGesture?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleGesture = () => {
    unlockSharedAudio();
    onGesture?.();
  };

  if (!globalListenersBound) {
    globalListenersBound = true;
    window.addEventListener('pointerdown', handleGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', handleGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', handleGesture, {
      capture: true,
      passive: true,
    });

    return () => {
      globalListenersBound = false;
      window.removeEventListener('pointerdown', handleGesture, { capture: true });
      window.removeEventListener('touchstart', handleGesture, { capture: true });
      window.removeEventListener('keydown', handleGesture, { capture: true });
    };
  }

  return () => {};
}

/**
 * Triggers a subtle haptic pulse on supported Android devices strictly after
 * user activation so Chrome never emits [Intervention] warnings.
 */
export function triggerSafeHaptic(pattern: number | number[] = 8, muted = false): void {
  if (muted || typeof navigator === 'undefined') return;
  try {
    if (!hasUserActivation()) return;
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported platforms
  }
}

export interface IntroCueSchedule {
  whooshDelaySec: number | null;
  markerTapDelaySec: number | null;
  chimeDelaySec: number | null;
}

/**
 * Pure helper computing remaining intro sound cue offsets given how many seconds
 * have already elapsed since the 3.0s intro mounted.
 * - 0.00s - 0.45s: layered paper-brush whoosh
 * - 0.62s: tight dry marker/wood micro-tap as LOCK! snaps into place
 * - 0.95s: rich resonant metallic lock chime ("ting!") synced to Ring 1
 */
export function computeRemainingIntroCues(elapsedSec: number): IntroCueSchedule {
  const safeElapsed = Math.max(0, elapsedSec);
  return {
    whooshDelaySec: safeElapsed < 0.28 ? 0 : null,
    markerTapDelaySec: safeElapsed <= 0.68 ? Math.max(0, 0.62 - safeElapsed) : null,
    chimeDelaySec: safeElapsed <= 1.05 ? Math.max(0, 0.95 - safeElapsed) : null,
  };
}

/**
 * Schedules the 3 procedural LOCK! boot-screen audio cues on the shared AudioContext.
 * Plays immediately if autoplay is permitted or already unlocked (e.g. Replay badge),
 * and seamlessly catches up mid-intro if the user touches the screen during playback.
 */
export function startIntroSoundtrack(isMuted: () => boolean): () => void {
  const mountPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let stopped = false;
  let whooshFired = false;
  let tapFired = false;
  let chimeFired = false;

  const activeSources: AudioScheduledSourceNode[] = [];
  const activeNodes: AudioNode[] = [];

  const scheduleOnRunningCtx = (ctx: AudioContext) => {
    if (stopped || isMuted() || ctx.state !== 'running') return;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedSec = Math.max(0, (nowPerf - mountPerfMs) / 1000);
    const cues = computeRemainingIntroCues(elapsedSec);
    const now = ctx.currentTime;

    try {
      // 1. 0.00s - 0.45s: Layered paper-brush whoosh (bandpass 500Hz -> 2600Hz + subtle low paper-snap)
      if (!whooshFired && cues.whooshDelaySec !== null) {
        whooshFired = true;
        const startT = now + cues.whooshDelaySec;
        const remainingWhoosh = Math.max(0.16, 0.45 - elapsedSec);
        const noiseBuf = getSharedNoiseBuffer(ctx);

        if (noiseBuf) {
          const noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = noiseBuf;

          const bandpass = ctx.createBiquadFilter();
          bandpass.type = 'bandpass';
          bandpass.Q.setValueAtTime(1.45, startT);
          bandpass.frequency.setValueAtTime(500, startT);
          bandpass.frequency.exponentialRampToValueAtTime(2600, startT + remainingWhoosh);

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, startT);
          gain.gain.linearRampToValueAtTime(0.18, startT + Math.min(0.055, remainingWhoosh * 0.25));
          gain.gain.exponentialRampToValueAtTime(0.0001, startT + remainingWhoosh);

          noiseSrc.connect(bandpass);
          bandpass.connect(gain);
          gain.connect(ctx.destination);
          noiseSrc.start(startT);
          noiseSrc.stop(startT + remainingWhoosh + 0.02);

          activeSources.push(noiseSrc);
          activeNodes.push(bandpass, gain);
        }

        // Subtle low paper-snap onset transient
        const snapOsc = ctx.createOscillator();
        snapOsc.type = 'triangle';
        snapOsc.frequency.setValueAtTime(178, startT);
        snapOsc.frequency.exponentialRampToValueAtTime(62, startT + 0.044);

        const snapGain = ctx.createGain();
        snapGain.gain.setValueAtTime(0.0001, startT);
        snapGain.gain.linearRampToValueAtTime(0.095, startT + 0.004);
        snapGain.gain.exponentialRampToValueAtTime(0.0001, startT + 0.048);

        snapOsc.connect(snapGain);
        snapGain.connect(ctx.destination);
        snapOsc.start(startT);
        snapOsc.stop(startT + 0.055);

        activeSources.push(snapOsc);
        activeNodes.push(snapGain);
      }

      // 2. 0.62s: Tight dry marker/wood micro-tap as LOCK! snaps into place
      if (!tapFired && cues.markerTapDelaySec !== null) {
        tapFired = true;
        const tapT = now + cues.markerTapDelaySec;

        const woodOsc = ctx.createOscillator();
        woodOsc.type = 'triangle';
        woodOsc.frequency.setValueAtTime(760, tapT);
        woodOsc.frequency.exponentialRampToValueAtTime(270, tapT + 0.028);

        const woodGain = ctx.createGain();
        woodGain.gain.setValueAtTime(0.0001, tapT);
        woodGain.gain.linearRampToValueAtTime(0.13, tapT + 0.0025);
        woodGain.gain.exponentialRampToValueAtTime(0.0001, tapT + 0.034);

        woodOsc.connect(woodGain);
        woodGain.connect(ctx.destination);
        woodOsc.start(tapT);
        woodOsc.stop(tapT + 0.04);
        activeSources.push(woodOsc);
        activeNodes.push(woodGain);

        const noiseBuf = getSharedNoiseBuffer(ctx);
        if (noiseBuf) {
          const clickSrc = ctx.createBufferSource();
          clickSrc.buffer = noiseBuf;

          const clickFilter = ctx.createBiquadFilter();
          clickFilter.type = 'bandpass';
          clickFilter.frequency.setValueAtTime(2150, tapT);
          clickFilter.Q.setValueAtTime(2.0, tapT);

          const clickGain = ctx.createGain();
          clickGain.gain.setValueAtTime(0.0001, tapT);
          clickGain.gain.linearRampToValueAtTime(0.085, tapT + 0.002);
          clickGain.gain.exponentialRampToValueAtTime(0.0001, tapT + 0.02);

          clickSrc.connect(clickFilter);
          clickFilter.connect(clickGain);
          clickGain.connect(ctx.destination);
          clickSrc.start(tapT);
          clickSrc.stop(tapT + 0.025);

          activeSources.push(clickSrc);
          activeNodes.push(clickFilter, clickGain);
        }
      }

      // 3. 0.95s: Rich resonant metallic lock chime ("ting!") synced to Crimson Ring 1
      if (!chimeFired && cues.chimeDelaySec !== null) {
        chimeFired = true;
        const tBell = now + cues.chimeDelaySec;

        const bellMaster = ctx.createGain();
        bellMaster.gain.setValueAtTime(0.0001, tBell);
        bellMaster.gain.linearRampToValueAtTime(0.22, tBell + 0.004);
        bellMaster.gain.exponentialRampToValueAtTime(0.0001, tBell + 1.304);
        bellMaster.connect(ctx.destination);
        activeNodes.push(bellMaster);

        const partials: Array<{ freq: number; amp: number; decay: number }> = [
          { freq: 1318.51, amp: 0.72, decay: 1.3 }, // E6 fundamental
          { freq: 2637.02, amp: 0.2, decay: 0.96 }, // 2nd harmonic partial
          { freq: 3951.07, amp: 0.08, decay: 0.68 }, // 3rd harmonic partial
        ];

        for (const p of partials) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(p.freq, tBell);

          const pGain = ctx.createGain();
          pGain.gain.setValueAtTime(p.amp, tBell);
          pGain.gain.exponentialRampToValueAtTime(0.0001, tBell + p.decay);

          osc.connect(pGain);
          pGain.connect(bellMaster);
          osc.start(tBell);
          osc.stop(tBell + p.decay + 0.04);

          activeSources.push(osc);
          activeNodes.push(pGain);
        }
      }
    } catch {
      // Never block or throw if Web Audio fails
    }
  };

  // Attempt immediate playback if browser permits autoplay or audio is already unlocked (e.g. Replay)
  if (!isMuted()) {
    const existingOrPermitted =
      sharedCtx && sharedCtx.state !== 'closed'
        ? sharedCtx
        : hasUserActivation()
          ? getSharedAudioContext(false)
          : null;

    if (existingOrPermitted) {
      if (existingOrPermitted.state === 'running') {
        scheduleOnRunningCtx(existingOrPermitted);
      } else if (existingOrPermitted.state === 'suspended' && hasUserActivation()) {
        void existingOrPermitted
          .resume()
          .then(() => scheduleOnRunningCtx(existingOrPermitted))
          .catch(() => {});
      }
    }
  }

  // If user taps/presses any key during the 3.0s intro, seamlessly play remaining cues immediately
  const unsubscribe = onSharedAudioRunning((ctx) => {
    scheduleOnRunningCtx(ctx);
  });

  return () => {
    stopped = true;
    unsubscribe();
    for (const src of activeSources) {
      try {
        src.stop();
      } catch {
        // Already ended
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    activeSources.length = 0;

    for (const node of activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    activeNodes.length = 0;
  };
}
