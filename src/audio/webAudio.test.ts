import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRemainingIntroCues,
  startIntroSoundtrack,
  triggerSafeHaptic,
  unlockSharedAudio,
} from './webAudio';

test('computeRemainingIntroCues schedules all 3 cues at t=0 and drops elapsed cues mid-intro', () => {
  const atStart = computeRemainingIntroCues(0);
  assert.equal(atStart.whooshDelaySec, 0);
  assert.equal(atStart.markerTapDelaySec, 0.62);
  assert.equal(atStart.chimeDelaySec, 0.95);

  // User taps screen at 0.35s: whoosh elapsed, marker tap in 0.27s, chime in 0.60s
  const midIntro = computeRemainingIntroCues(0.35);
  assert.equal(midIntro.whooshDelaySec, null);
  assert.ok(midIntro.markerTapDelaySec !== null && Math.abs(midIntro.markerTapDelaySec - 0.27) < 0.001);
  assert.ok(midIntro.chimeDelaySec !== null && Math.abs(midIntro.chimeDelaySec - 0.6) < 0.001);

  // User taps at 0.80s: only the 0.95s chime remains (0.15s away)
  const lateIntro = computeRemainingIntroCues(0.8);
  assert.equal(lateIntro.whooshDelaySec, null);
  assert.equal(lateIntro.markerTapDelaySec, null);
  assert.ok(lateIntro.chimeDelaySec !== null && Math.abs(lateIntro.chimeDelaySec - 0.15) < 0.001);

  // Past 1.1s: all intro cues already passed
  const holdPhase = computeRemainingIntroCues(1.4);
  assert.equal(holdPhase.whooshDelaySec, null);
  assert.equal(holdPhase.markerTapDelaySec, null);
  assert.equal(holdPhase.chimeDelaySec, null);
});

test('shared Web Audio helpers and haptics are completely fail-safe in headless/non-browser environments', () => {
  assert.doesNotThrow(() => {
    const ctx = unlockSharedAudio();
    assert.equal(ctx, null);
    triggerSafeHaptic(8, false);
    const stop = startIntroSoundtrack(() => false);
    stop();
  });
});
