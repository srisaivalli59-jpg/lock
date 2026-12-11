import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSoCloseInsight,
  computeSoloPbSplit,
  createMatchState,
  passChitClassic,
  sanitizeStateForSeat,
  triggerTeacherFreeze,
} from './engine';
import {
  STAMP_CATALOG,
  createInitialProgression,
  evaluateRoundProgression,
} from './progression';
import { STARTER_TOPICS } from './topics';
import { isDeskThemeUnlocked } from '../utils/themeStorage';

test('STAMP_CATALOG contains 16 unlockable stamps and evaluateRoundProgression unlocks Step 3 stamps', () => {
  assert.equal(STAMP_CATALOG.length, 16);

  const initial = createInitialProgression();
  const res = evaluateRoundProgression(initial, {
    wonRound: true,
    usedFakeLockThisRound: true,
    bluffsLandedThisRound: 2,
    baitedBotPersonas: ['bluffer', 'speedy', 'cautious'],
    reactionMs: 240,
    roundDurationMs: 12000,
    topicId: 'fruits',
    passingMode: 'rush',
    isMatchEnd: true,
    wonMatch: true,
    falseLocksInMatch: 0,
    houseRulesActive: true,
    teachersComingActive: true,
    teacherPenaltiesInRound: 0,
    now: 1000,
  });

  assert.ok(res.newlyUnlockedStamps.includes('bluffed_amit'));
  assert.ok(res.newlyUnlockedStamps.includes('bluffed_priya'));
  assert.ok(res.newlyUnlockedStamps.includes('bluffed_golu'));
  assert.ok(res.newlyUnlockedStamps.includes('sub_300_reflex'));
  assert.ok(res.newlyUnlockedStamps.includes('house_rules_chaos'));
  assert.ok(res.newlyUnlockedStamps.includes('rush_champion'));
  assert.ok(res.newlyUnlockedStamps.includes('teacher_survived'));
});

test('isDeskThemeUnlocked enforces Lv.1 free themes and Lv.3/6/10 unlockable notebook skins', () => {
  assert.equal(isDeskThemeUnlocked('classic', 1), true);
  assert.equal(isDeskThemeUnlocked('chalkboard', 1), true);
  assert.equal(isDeskThemeUnlocked('midnight', 1), true);

  assert.equal(isDeskThemeUnlocked('graph', 2), false);
  assert.equal(isDeskThemeUnlocked('graph', 3), true);

  assert.equal(isDeskThemeUnlocked('exam', 5), false);
  assert.equal(isDeskThemeUnlocked('exam', 6), true);

  assert.equal(isDeskThemeUnlocked('doodle', 9), false);
  assert.equal(isDeskThemeUnlocked('doodle', 10), true);
});

test('Reverse Bench house rule flips passDirection between clockwise (1) and counter-clockwise (-1) every 5 passes', () => {
  let state = createMatchState({
    mode: 'bots',
    topic: STARTER_TOPICS[0],
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    houseRules: { teachersComing: false, reverseBench: true },
    now: 1000,
  });
  assert.equal(state.passDirection, 1);

  for (let i = 0; i < 5; i++) {
    const activeSeat = state.seats[state.activeTurnSeat];
    const passable =
      activeSeat.hand.find((c) => c.itemId !== activeSeat.lastReceivedItemId) ??
      activeSeat.hand[0];
    const res = passChitClassic(state, state.activeTurnSeat, passable.id, 1100 + i * 100);
    assert.equal(res.ok, true);
    if (res.ok) {
      state = res.state;
    }
  }

  assert.equal(state.totalPassesInRound, 5);
  assert.equal(state.passDirection, -1);
});

test("Teacher's Coming! house rule deducts 1 point (floor 0) when passing during active 1.5s freeze", () => {
  let state = createMatchState({
    mode: 'bots',
    topic: STARTER_TOPICS[0],
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    houseRules: { teachersComing: true, reverseBench: false },
    now: 1000,
  });
  state.seats[0].score = 2;

  state = triggerTeacherFreeze(state, 2000);
  assert.equal(state.teacherFreezeUntil, 3500);

  const chit = state.seats[0].hand[0];
  const res = passChitClassic(state, 0, chit.id, 2500);
  assert.equal(res.ok, true);
  if (res.ok) {
    state = res.state;
  }
  assert.equal(state.seats[0].score, 1);
  assert.equal(state.lastStamp?.type, 'teacher_caught');
});

test('computeSoCloseInsight and computeSoloPbSplit return accurate feedback', () => {
  const state = createMatchState({
    mode: 'bots',
    topic: STARTER_TOPICS[0],
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 1000,
  });
  state.phase = 'round_end';
  state.roundSummary = {
    roundNumber: 1,
    winnerSeat: 2,
    winnerName: 'Priya',
    winningItemId: 'mango',
    winningItemLabel: 'Mango',
    roundDurationMs: 12000,
    winnerChits: state.seats[2].hand.slice(0, 4),
    rankings: [
      {
        seatIndex: 2,
        name: 'Priya',
        isBot: true,
        reactionMs: 0,
        roundPoints: 3,
        totalScore: 3,
        rank: 1,
        missed: false,
        statusLabel: 'LOCK!',
      },
      {
        seatIndex: 0,
        name: 'You',
        isBot: false,
        reactionMs: 110,
        roundPoints: 1,
        totalScore: 1,
        rank: 2,
        missed: false,
        statusLabel: 'Safe',
      },
    ],
  };

  const view = sanitizeStateForSeat(state, 0);
  const insight = computeSoCloseInsight(view);
  assert.ok(insight && insight.includes('Priya beat you by 110ms'));

  // Solo PB split check
  const soloState = createMatchState({
    mode: 'solo',
    topic: STARTER_TOPICS[0],
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 5,
    now: 1000,
  });
  const soloView = sanitizeStateForSeat(soloState, 0);
  const splitAhead = computeSoloPbSplit(
    soloView,
    { bestTotalMs: 25000, fastestRoundMs: 4500, bestReactionMs: 200, cleanRunsCompleted: 1 },
    4200
  );
  assert.ok(splitAhead);
  assert.equal(splitAhead.ahead, true);
  assert.ok(splitAhead.label.includes('ahead of PB'));
});
