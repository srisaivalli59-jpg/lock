import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultProgression,
  evaluateRoundProgression,
  getDailyChallengeForDate,
  getLevelInfo,
  getUnlockedStampCount,
  isDailyChallengeCompleted,
} from './progression';

test('getLevelInfo scales cleanly from Lv.1 Backbencher upward', () => {
  const lv1 = getLevelInfo(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.rankTitle, 'Backbencher');
  assert.equal(lv1.progressPct, 0);

  const lv2 = getLevelInfo(150);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.rankTitle, 'Desk Ace');

  const lv3 = getLevelInfo(150 + 200);
  assert.equal(lv3.level, 3);
  assert.equal(lv3.rankTitle, 'Chit Shark');
});

test('getDailyChallengeForDate returns deterministic daily challenge per date', () => {
  const a1 = getDailyChallengeForDate('2026-12-08');
  const a2 = getDailyChallengeForDate('2026-12-08');
  assert.equal(a1.id, a2.id);
  assert.ok(a1.xpReward >= 100);
});

test('evaluateRoundProgression unlocks stamps, updates streak, and completes daily challenge', () => {
  let prog = createDefaultProgression();

  // Round 1 win with fast reaction & bluff
  const r1 = evaluateRoundProgression(prog, {
    wonRound: true,
    usedFakeLockThisRound: true,
    bluffsLandedThisRound: 1,
    reactionMs: 820,
    roundDurationMs: 11200,
    topicId: 'fruits',
    passingMode: 'rush',
    isMatchEnd: false,
    wonMatch: false,
    falseLocksInMatch: 0,
    dateKey: '2026-12-08',
    now: 1700000000000,
  });
  prog = r1.progression;
  assert.equal(prog.winStreak, 1);
  assert.ok(r1.newlyUnlockedStamps.includes('first_thap'));
  assert.ok(r1.newlyUnlockedStamps.includes('bluff_master'));
  assert.ok(r1.newlyUnlockedStamps.includes('speed_demon'));
  assert.ok(prog.xp > 100);

  // Round 2 & 3 wins across new topics -> 3-win streak + topic_explorer + clean_sweep
  const r2 = evaluateRoundProgression(prog, {
    wonRound: true,
    usedFakeLockThisRound: false,
    bluffsLandedThisRound: 0,
    reactionMs: null,
    roundDurationMs: 18000,
    topicId: 'sports',
    passingMode: 'classic',
    isMatchEnd: false,
    wonMatch: false,
    falseLocksInMatch: 0,
    dateKey: '2026-12-08',
    now: 1700000010000,
  });
  prog = r2.progression;
  assert.equal(prog.winStreak, 2);

  const r3 = evaluateRoundProgression(prog, {
    wonRound: true,
    usedFakeLockThisRound: true,
    bluffsLandedThisRound: 0,
    reactionMs: null,
    roundDurationMs: 14000,
    topicId: 'animals',
    passingMode: 'classic',
    isMatchEnd: true,
    wonMatch: true,
    falseLocksInMatch: 0,
    dateKey: '2026-12-08',
    now: 1700000020000,
  });
  prog = r3.progression;
  assert.equal(prog.winStreak, 3);
  assert.ok(r3.newlyUnlockedStamps.includes('three_win_streak'));
  assert.ok(r3.newlyUnlockedStamps.includes('topic_explorer'));
  assert.ok(r3.newlyUnlockedStamps.includes('clean_sweep'));
  assert.equal(getUnlockedStampCount(prog), 6);
  assert.equal(isDailyChallengeCompleted(prog, '2026-12-08'), true);
});
