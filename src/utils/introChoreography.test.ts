import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_PARCHIS,
  INTRO_TIMELINE,
  computeViewportIntroLayout,
  createDeskParticles,
  generateScatterParchis,
  getIntroThemePalette,
  getRushCadenceTimestamps,
  stepDeskParticles,
} from './introChoreography';

test('INTRO_TIMELINE enforces exact 3.6s 3-scene structure, 90ms hit-stop, and sleek reduced-motion timing', () => {
  assert.equal(INTRO_TIMELINE.scene1EndMs, 900);
  assert.equal(INTRO_TIMELINE.scene2StartMs, 900);
  assert.equal(INTRO_TIMELINE.scene3StartMs, 2100);
  assert.equal(INTRO_TIMELINE.totalMs, 3600);
  assert.equal(INTRO_TIMELINE.hitStopDurationMs, 90);
  assert.ok(INTRO_TIMELINE.reducedMotionTotalMs <= 600);
  assert.ok(INTRO_TIMELINE.skipMiniThapMs >= 160 && INTRO_TIMELINE.skipMiniThapMs <= 260);
});

test('16-parchi scatter covers all 4 seat directions evenly plus 4 hero L-O-C-K chits', () => {
  const scatter = generateScatterParchis();
  assert.equal(scatter.length, 12);
  assert.equal(HERO_PARCHIS.length, 4);
  assert.equal(scatter.length + HERO_PARCHIS.length, 16);

  const counts = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const s of scatter) counts[s.direction]++;
  assert.deepEqual(counts, { top: 3, right: 3, bottom: 3, left: 3 });

  assert.equal(
    HERO_PARCHIS.map((h) => h.letter).join(''),
    'LOCK'
  );
});

test('Rush cadence timestamps strictly accelerate across Scene 2', () => {
  const stamps = getRushCadenceTimestamps();
  assert.ok(stamps.length >= 7);
  assert.ok(stamps[0] >= INTRO_TIMELINE.scene2StartMs);
  assert.ok(stamps[stamps.length - 1] < INTRO_TIMELINE.scene3StartMs);

  let prevGap = Infinity;
  for (let i = 1; i < stamps.length; i++) {
    const gap = stamps[i] - stamps[i - 1];
    assert.ok(gap > 0, 'cadence timestamps must strictly increase');
    assert.ok(gap <= prevGap, `expected accelerating cadence, got ${gap}ms after ${prevGap}ms`);
    prevGap = gap;
  }
});

test('Theme palettes cover Classic, Chalkboard, and Midnight cleanly and dust particles stay bounded', () => {
  for (const theme of ['classic', 'chalkboard', 'midnight'] as const) {
    const pal = getIntroThemePalette(theme);
    assert.ok(pal.coverBg.startsWith('#'));
    assert.ok(pal.confettiColors.length >= 4);
  }

  const particles = createDeskParticles(24, 1280, 720);
  assert.equal(particles.length, 24);
  for (let step = 0; step < 120; step++) {
    stepDeskParticles(particles, 0.016, 1280, 720);
  }
  for (const p of particles) {
    assert.ok(p.x >= -10 && p.x <= 1290);
    assert.ok(p.y >= -10 && p.y <= 730);
  }
});

test('computeViewportIntroLayout adapts scatter bounds and ellipse shape across mobile, tablet, desktop, and ultrawide', () => {
  const mobile = computeViewportIntroLayout(390, 844); // ~9:20 portrait
  const tablet = computeViewportIntroLayout(768, 1024); // 3:4
  const desktop = computeViewportIntroLayout(1440, 900); // 16:10
  const ultrawide = computeViewportIntroLayout(2100, 900); // 21:9

  assert.equal(mobile.orientation, 'portrait');
  assert.equal(tablet.orientation, 'square');
  assert.equal(desktop.orientation, 'landscape');
  assert.equal(ultrawide.orientation, 'ultrawide');

  // Portrait has a balanced vertical orbit relative to X; Desktop has a wider horizontal ellipse
  assert.ok(mobile.orbitRadiusY >= mobile.orbitRadiusX);
  assert.ok(desktop.orbitRadiusX > desktop.orbitRadiusY * 1.4);
  assert.ok(ultrawide.orbitRadiusX >= desktop.orbitRadiusX);
  assert.ok(mobile.scatterEntryX < desktop.scatterEntryX);
});
