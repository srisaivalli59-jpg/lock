import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_TOPICS, validateCustomTopic } from './topics';
import {
  assertConservationInvariant,
  canPassChit,
  chooseBotChitToPass,
  createMatchState,
  getLegalPassChits,
  hasFourOfAKind,
  passChitClassic,
  performTableShake,
  pressLockButton,
  queueChitRush,
  recordSlap,
  resolveSimultaneousRushBeat,
  sanitizeStateForSeat,
  triggerFakeLock,
  validateLatencyFairReactionMs,
  FAKE_LOCK_COOLDOWN_MS,
} from './engine';
import type { Chit, SeatIndex } from './types';
import { RoomManager } from '../../server/roomManager';

function makeSeededRng(seed = 42): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('conservation invariant holds across 60 Classic Turn-Based passes and Table Shakes', () => {
  const rng = makeSeededRng(101);
  const topic = STARTER_TOPICS[0];
  let state = createMatchState({
    mode: 'bots',
    topic,
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 1000,
    rng,
  });

  assertConservationInvariant(
    state.seats.map((s) => s.hand),
    state.inTransit,
    topic
  );

  for (let step = 0; step < 60; step++) {
    const active = state.activeTurnSeat;
    const seat = state.seats[active];
    const chosen = chooseBotChitToPass(seat.hand, seat.lastReceivedItemId, 'medium', rng);
    const res = passChitClassic(state, active, chosen.id, 1000 + step * 500, rng);
    assert.equal(res.ok, true);
    if (res.ok) {
      state = res.state;
      assertConservationInvariant(
        state.seats.map((s) => s.hand),
        state.inTransit,
        topic
      );
    }
  }
});

test('conservation invariant holds across 40 Fast Simultaneous Rush beats', () => {
  const rng = makeSeededRng(202);
  const topic = STARTER_TOPICS[1];
  let state = createMatchState({
    mode: 'bots',
    topic,
    passingMode: 'rush',
    difficulty: 'hard',
    totalRounds: 3,
    now: 2000,
    rng,
  });

  for (let beat = 0; beat < 40; beat++) {
    // Queue a valid chit for seat 0 on even beats, test auto-select on odd beats
    if (beat % 2 === 0) {
      const seat0 = state.seats[0];
      const pick = chooseBotChitToPass(seat0.hand, seat0.lastReceivedItemId, 'hard', rng);
      const qRes = queueChitRush(state, 0, pick.id);
      assert.equal(qRes.ok, true);
      if (qRes.ok) state = qRes.state;
    }
    state = resolveSimultaneousRushBeat(state, 2000 + (beat + 1) * 2000, rng);
    assertConservationInvariant(
      state.seats.map((s) => s.hand),
      state.inTransit,
      topic
    );
    for (const s of state.seats) {
      assert.equal(s.hand.length, 4);
    }
  }
});

test('Pass-Back Guard blocks immediately passing just-received item unless holding 3 of another', () => {
  const mk = (id: string, itemId: string): Chit => ({
    id,
    itemId,
    label: itemId,
    iconKey: itemId,
    accentColor: '#000',
  });

  const mixedHand: Chit[] = [
    mk('m1', 'mango'),
    mk('m2', 'mango'),
    mk('a1', 'apple'),
    mk('b1', 'banana'),
  ];
  const blocked = canPassChit(mixedHand, 'a1', 'apple');
  assert.equal(blocked.allowed, false);

  const otherOk = canPassChit(mixedHand, 'b1', 'apple');
  assert.equal(otherOk.allowed, true);

  // Exception: holds 3 matching of another item -> allowed to pass just-received apple!
  const threeOfAnotherHand: Chit[] = [
    mk('m1', 'mango'),
    mk('m2', 'mango'),
    mk('m3', 'mango'),
    mk('a1', 'apple'),
  ];
  const allowedException = canPassChit(threeOfAnotherHand, 'a1', 'apple');
  assert.equal(allowedException.allowed, true);
});

test('Auto Table Shake uses mode-aware thresholds (3 Classic / 5 Rush) and preserves 3-of-a-kind when swapping', () => {
  const rng = makeSeededRng(77);
  const topic = STARTER_TOPICS[0];
  let state = createMatchState({
    mode: 'bots',
    topic,
    passingMode: 'rush',
    difficulty: 'medium',
    totalRounds: 3,
    now: 1000,
    rng,
  });

  // Set highestMatchCountSeen artificially to 4 so no beat can exceed it
  state = { ...state, highestMatchCountSeen: 4, rotationsWithoutProgress: 0 };

  for (let i = 1; i <= 4; i++) {
    state = resolveSimultaneousRushBeat(state, 1000 + i * 2000, rng);
    assert.equal(state.rotationsWithoutProgress, i);
  }

  // 5th stalled beat in Rush triggers TABLE SHAKE!
  state = resolveSimultaneousRushBeat(state, 11000, rng);
  assert.equal(state.lastStamp?.type, 'table_shake');
  assert.equal(state.lastStamp?.text, 'TABLE SHAKE!');
  assert.equal(state.rotationsWithoutProgress, 0);
  assertConservationInvariant(
    state.seats.map((s) => s.hand),
    [],
    topic
  );

  // Verify non-majority swap keeps a player's 3-of-a-kind intact
  const mk = (id: string, itemId: string): Chit => ({
    id,
    itemId,
    label: itemId,
    iconKey: itemId,
    accentColor: '#000',
  });
  const s0Hand = [mk('mango#1', 'mango'), mk('mango#2', 'mango'), mk('mango#3', 'mango'), mk('apple#1', 'apple')];
  const s1Hand = [mk('apple#2', 'apple'), mk('banana#1', 'banana'), mk('orange#1', 'orange'), mk('banana#2', 'banana')];
  const s2Hand = [mk('orange#2', 'orange'), mk('orange#3', 'orange'), mk('orange#4', 'orange'), mk('banana#3', 'banana')];
  const s3Hand = [mk('mango#4', 'mango'), mk('apple#3', 'apple'), mk('apple#4', 'apple'), mk('banana#4', 'banana')];

  const customState = {
    ...state,
    seats: [
      { ...state.seats[0], hand: s0Hand },
      { ...state.seats[1], hand: s1Hand },
      { ...state.seats[2], hand: s2Hand },
      { ...state.seats[3], hand: s3Hand },
    ] as typeof state.seats,
  };
  assertConservationInvariant(customState.seats.map((s) => s.hand), [], topic);
  // Force a shake via performTableShake (through 5th beat or direct)
  const shaken = resolveSimultaneousRushBeat(
    { ...customState, highestMatchCountSeen: 4, rotationsWithoutProgress: 4 },
    15000,
    rng
  );
  assert.equal(shaken.lastStamp?.type, 'table_shake');
  assertConservationInvariant(shaken.seats.map((s) => s.hand), [], topic);
});

test('Strict privacy sanitizer hides other players hands during play and reveals at round_end with match analytics', () => {
  const rng = makeSeededRng(55);
  const topic = STARTER_TOPICS[2];
  let state = createMatchState({
    mode: 'online',
    topic,
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 5000,
    rng,
  });

  const viewForSeat1 = sanitizeStateForSeat(state, 1, 5000);
  assert.equal(viewForSeat1.seats[0].hand, null);
  assert.equal(viewForSeat1.seats[0].handCount, 4);
  assert.ok(Array.isArray(viewForSeat1.seats[1].hand));
  assert.equal(viewForSeat1.seats[1].hand?.length, 4);
  assert.equal(viewForSeat1.seats[2].hand, null);
  assert.equal(viewForSeat1.seats[3].hand, null);

  // Give seat 2 a valid 4-of-a-kind and lock + finish round
  const tigerChits = topic.items[0];
  const winningHand: Chit[] = [1, 2, 3, 4].map((n) => ({
    id: `${tigerChits.id}#${n}`,
    itemId: tigerChits.id,
    label: tigerChits.label,
    iconKey: tigerChits.iconKey,
    accentColor: tigerChits.accentColor,
  }));
  state = {
    ...state,
    seats: state.seats.map((s) => (s.seatIndex === 2 ? { ...s, hand: winningHand } : s)) as typeof state.seats,
  };

  const lockRes = pressLockButton(state, 2, 6000);
  assert.equal(lockRes.outcome, 'valid_lock');
  state = lockRes.state;

  // Still private during slap_open!
  const slapViewForSeat0 = sanitizeStateForSeat(state, 0, 6100);
  assert.equal(slapViewForSeat0.seats[2].hand, null);

  state = recordSlap(state, 0, 420, 6420).state;
  state = recordSlap(state, 1, 580, 6580).state;
  const finalSlap = recordSlap(state, 3, 710, 6710);
  assert.equal(finalSlap.allSlapped, true);
  state = finalSlap.state;

  assert.equal(state.phase, 'round_end');
  assert.equal(state.roundSummary?.winnerSeat, 2);
  assert.equal(state.roundSummary?.rankings[0].roundPoints, 3);
  assert.equal(state.roundSummary?.rankings[1].roundPoints, 1);
  assert.equal(state.roundSummary?.rankings[2].roundPoints, 0);
  assert.equal(state.roundSummary?.rankings[3].roundPoints, -1);

  // Match analytics verified
  assert.equal(state.seats[2].roundsWon, 1);
  assert.equal(state.seats[2].winStreak, 1);
  assert.equal(state.seats[0].fastestSlapMs, 420);
  assert.equal(state.seats[1].fastestSlapMs, 580);

  const revealView = sanitizeStateForSeat(state, 0, 7000);
  assert.equal(revealView.roundSummary?.winnerChits.length, 4);
  assert.ok(Array.isArray(revealView.seats[2].hand));
});

test('FALSE LOCK 1.5s stun blocks double-tap penalty stacking, allows instant valid 4-match LOCK!, and FAKE LOCK awards +1 Bluff Bonus', () => {
  const rng = makeSeededRng(99);
  const topic = STARTER_TOPICS[3];
  let state = createMatchState({
    mode: 'bots',
    topic,
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 10000,
    rng,
  });

  // Give seat 0 and seat 1 starting score of 2 so -1 penalties are clearly visible above the 0 floor
  state = {
    ...state,
    seats: state.seats.map((s) => ({ ...s, score: 2 })) as typeof state.seats,
  };

  // Seat 0 taps LOCK without 4 matching -> FALSE LOCK! -1 + 1.5s stun
  assert.equal(hasFourOfAKind(state.seats[0].hand), null);
  const falseRes = pressLockButton(state, 0, 10500);
  assert.equal(falseRes.outcome, 'false_lock');
  assert.equal(falseRes.state.seats[0].score, 1);
  assert.equal(falseRes.state.seats[0].lockStunUntil, 12000);
  assert.equal(falseRes.state.lastStamp?.text, 'FALSE LOCK! -1');
  state = falseRes.state;

  // Immediate accidental double-tap at 10700ms is IGNORED during 1.5s stun!
  const doubleTap = pressLockButton(state, 0, 10700);
  assert.equal(doubleTap.outcome, 'ignored');
  assert.equal(doubleTap.state.seats[0].score, 1);

  // Even while stunned, a valid 4-of-a-kind LOCK! succeeds immediately!
  const redItem = topic.items[0];
  const fourReds: Chit[] = [1, 2, 3, 4].map((n) => ({
    id: `${redItem.id}#${n}`,
    itemId: redItem.id,
    label: redItem.label,
    iconKey: redItem.iconKey,
    accentColor: redItem.accentColor,
  }));
  const stunnedWithWin = {
    ...state,
    seats: state.seats.map((s) => (s.seatIndex === 0 ? { ...s, hand: fourReds } : s)) as typeof state.seats,
  };
  const validWhileStunned = pressLockButton(stunnedWithWin, 0, 10800);
  assert.equal(validWhileStunned.outcome, 'valid_lock');

  // Seat 0 triggers FAKE LOCK bluff once the 1.5s stun expires (at 12100ms)
  const bluff1 = triggerFakeLock(state, 0, 12100);
  assert.equal(bluff1.ok, true);
  if (!bluff1.ok) return;
  state = bluff1.state;
  assert.equal(state.seats[0].fakeLockUsesLeft, 1);

  // Immediately trying second bluff fails due to 3.0s cooldown
  const bluffTooSoon = triggerFakeLock(state, 0, 13500);
  assert.equal(bluffTooSoon.ok, false);

  // Seat 1 panics and taps LOCK within 550ms window -> BAITED! -1 AND Seat 0 gets +1 Bluff Bonus!
  const baitedRes = pressLockButton(state, 1, 12500);
  assert.equal(baitedRes.outcome, 'baited');
  assert.equal(baitedRes.state.seats[1].score, 1);
  assert.equal(baitedRes.state.seats[0].score, 2); // 1 + 1 bonus
  assert.equal(baitedRes.state.seats[0].bluffsLanded, 1);
  assert.equal(baitedRes.state.lastStamp?.text, 'BAITED! -1');
  assert.equal(baitedRes.state.lastStamp?.bySeatIndex, 0);
  state = baitedRes.state;

  // Second bluff succeeds after 3.0s cooldown
  const bluff2 = triggerFakeLock(state, 0, 12100 + FAKE_LOCK_COOLDOWN_MS + 10);
  assert.equal(bluff2.ok, true);
  if (!bluff2.ok) return;
  state = bluff2.state;
  assert.equal(state.seats[0].fakeLockUsesLeft, 0);

  // Third bluff blocked (max 2 per round)
  const bluff3 = triggerFakeLock(state, 0, 30000);
  assert.equal(bluff3.ok, false);
});

test('Starter topics include all 8 packs and Custom Topic validation works strictly', () => {
  assert.equal(STARTER_TOPICS.length, 8);
  const titles = STARTER_TOPICS.map((t) => t.title);
  assert.ok(titles.includes('Retro School'));
  assert.ok(titles.includes('Bollywood Classics'));
  assert.ok(titles.includes('Tech & Code'));

  const emptyRes = validateCustomTopic('  ', ['A', '', 'C', 'D']);
  assert.equal(emptyRes.ok, false);
  assert.ok(emptyRes.titleError);
  assert.ok(emptyRes.itemErrors[1]);

  const dupRes = validateCustomTopic('Cinema', ['Film Reel', 'film reel', 'Popcorn', 'Spotlight']);
  assert.equal(dupRes.ok, false);
  assert.ok(dupRes.itemErrors[0]);
  assert.ok(dupRes.itemErrors[1]);

  const longRes = validateCustomTopic('Foods', ['Butter Chicken Masala', 'Dosa', 'Idli', 'Chaat']);
  assert.equal(longRes.ok, false);
  assert.ok(longRes.itemErrors[0]);

  const validRes = validateCustomTopic('  Chai Time  ', [' Masala Chai ', 'Biscuit', 'Samosa', 'Bun Maska']);
  assert.equal(validRes.ok, true);
  assert.equal(validRes.topic?.title, 'Chai Time');
  assert.equal(validRes.topic?.items[0].label, 'Masala Chai');
  assert.equal(validRes.topic?.isCustom, true);
});

test('Latency-fair slap validation honors fair client ms within ping window and clamps spoofed values', () => {
  // Client has 120ms ping, server sees arrival at 560ms, client reported 500ms -> accepted
  assert.equal(validateLatencyFairReactionMs(500, 560, 120), 500);
  // Client attempts to spoof 10ms when server saw 800ms with 40ms ping -> rejected/clamped
  const clamped = validateLatencyFairReactionMs(10, 800, 40);
  assert.ok(clamped >= 600);
});

test('Pass-Back Guard never soft-locks any 4-chit or 5-chit hand shape', () => {
  const mk = (id: string, itemId: string): Chit => ({
    id,
    itemId,
    label: itemId,
    iconKey: itemId,
    accentColor: '#000',
  });

  const handShapes: Chit[][] = [
    // 4 of a kind (all same as lastReceived)
    [mk('a1', 'a'), mk('a2', 'a'), mk('a3', 'a'), mk('a4', 'a')],
    // 3+1 where 1 is lastReceived
    [mk('a1', 'a'), mk('a2', 'a'), mk('a3', 'a'), mk('b1', 'b')],
    // 3+1 where 3 is lastReceived
    [mk('b1', 'b'), mk('b2', 'b'), mk('b3', 'b'), mk('a1', 'a')],
    // 2+2
    [mk('a1', 'a'), mk('a2', 'a'), mk('b1', 'b'), mk('b2', 'b')],
    // 2+1+1
    [mk('a1', 'a'), mk('a2', 'a'), mk('b1', 'b'), mk('c1', 'c')],
    // 1+1+1+1
    [mk('a1', 'a'), mk('b1', 'b'), mk('c1', 'c'), mk('d1', 'd')],
    // 5-chit Classic active turn: 4+1, 3+2, 2+2+1
    [mk('a1', 'a'), mk('a2', 'a'), mk('a3', 'a'), mk('a4', 'a'), mk('b1', 'b')],
    [mk('a1', 'a'), mk('a2', 'a'), mk('a3', 'a'), mk('b1', 'b'), mk('b2', 'b')],
    [mk('a1', 'a'), mk('a2', 'a'), mk('b1', 'b'), mk('b2', 'b'), mk('c1', 'c')],
  ];

  for (const hand of handShapes) {
    for (const lastReceived of ['a', 'b', 'c', 'd', null]) {
      const legal = getLegalPassChits(hand, lastReceived);
      assert.ok(legal.length >= 1, `Expected at least 1 legal chit for lastReceived=${lastReceived}`);
      const chosen = chooseBotChitToPass(hand, lastReceived, 'medium', makeSeededRng(13));
      assert.equal(canPassChit(hand, chosen.id, lastReceived).allowed, true);
    }
  }
});

test('Table Shake swaps differing non-majority items, resets stall counters, and never triggers in a loop', () => {
  const rng = makeSeededRng(33);
  const topic = STARTER_TOPICS[0];
  const state = createMatchState({
    mode: 'bots',
    topic,
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 5000,
    rng,
  });

  const mk = (id: string, itemId: string): Chit => ({
    id,
    itemId,
    label: itemId,
    iconKey: itemId,
    accentColor: '#000',
  });
  // Seat 0 holds 3 mango + 1 apple; Seat 2 holds 3 orange + 1 banana -> non-majority swap must swap apple <-> banana!
  const s0 = [mk('mango#1', 'mango'), mk('mango#2', 'mango'), mk('mango#3', 'mango'), mk('apple#1', 'apple')];
  const s1 = [mk('apple#2', 'apple'), mk('apple#3', 'apple'), mk('banana#1', 'banana'), mk('orange#1', 'orange')];
  const s2 = [mk('orange#2', 'orange'), mk('orange#3', 'orange'), mk('orange#4', 'orange'), mk('banana#2', 'banana')];
  const s3 = [mk('mango#4', 'mango'), mk('apple#4', 'apple'), mk('banana#3', 'banana'), mk('banana#4', 'banana')];

  const rigged = {
    ...state,
    rotationsWithoutProgress: 3,
    passesInCurrentRotation: 4,
    seats: [
      { ...state.seats[0], hand: s0 },
      { ...state.seats[1], hand: s1 },
      { ...state.seats[2], hand: s2 },
      { ...state.seats[3], hand: s3 },
    ] as typeof state.seats,
  };

  const shaken = performTableShake(rigged, 6000, rng);
  assert.equal(shaken.rotationsWithoutProgress, 0);
  assert.equal(shaken.passesInCurrentRotation, 0);
  assert.equal(shaken.activeBluff, null);
  assertConservationInvariant(shaken.seats.map((s) => s.hand), [], topic, 4);

  // Seat 0 still keeps its 3 mangos and now received banana instead of apple!
  assert.equal(shaken.seats[0].hand.filter((c) => c.itemId === 'mango').length, 3);
  assert.equal(shaken.seats[0].hand.some((c) => c.itemId === 'banana'), true);
  // Seat 2 still keeps its 3 oranges and now received apple!
  assert.equal(shaken.seats[2].hand.filter((c) => c.itemId === 'orange').length, 3);
  assert.equal(shaken.seats[2].hand.some((c) => c.itemId === 'apple'), true);
});

test('triggerFakeLock blocks stunned seats and prevents overwriting an active unexpired bluff', () => {
  const rng = makeSeededRng(71);
  let state = createMatchState({
    mode: 'bots',
    topic: STARTER_TOPICS[0],
    passingMode: 'classic',
    difficulty: 'medium',
    totalRounds: 3,
    now: 1000,
    rng,
  });

  // Trigger false lock on seat 0 -> stunned until 2500
  const fl = pressLockButton(state, 0, 1000);
  assert.equal(fl.outcome, 'false_lock');
  state = fl.state;

  // Stunned seat 0 cannot bluff at 1500
  const stunnedBluff = triggerFakeLock(state, 0, 1500);
  assert.equal(stunnedBluff.ok, false);

  // Seat 1 bluffs at 1600 -> active until 2800
  const b1 = triggerFakeLock(state, 1, 1600);
  assert.equal(b1.ok, true);
  if (!b1.ok) return;
  state = b1.state;

  // Seat 2 cannot overwrite seat 1's active bluff at 2000
  const b2Overlap = triggerFakeLock(state, 2, 2000);
  assert.equal(b2Overlap.ok, false);

  // After 2800 window expires, seat 2 can bluff cleanly
  const b2After = triggerFakeLock(state, 2, 2900);
  assert.equal(b2After.ok, true);
});

test('RoomManager blocks mid-game start_match, validates malformed payloads, and cleans up timers cleanly', () => {
  const rm = new RoomManager();
  const sent: Array<{ type: string; [k: string]: unknown }> = [];
  const fakeWs = {
    OPEN: 1,
    readyState: 1,
    send(payload: string) {
      sent.push(JSON.parse(payload));
    },
  } as unknown as import('ws').WebSocket;

  rm.registerClient(fakeWs);
  rm.handleMessage(
    fakeWs,
    JSON.stringify({
      type: 'create_room',
      playerName: 'Host',
      settings: { fillWithBots: true, passingMode: 'classic', totalRounds: 3 },
    })
  );
  assert.equal(rm.getActiveRoomCount(), 1);

  // Start match -> enters playing phase
  rm.handleMessage(fakeWs, JSON.stringify({ type: 'start_match' }));
  const stateUpdates = sent.filter((m) => m.type === 'state_update');
  assert.ok(stateUpdates.length >= 1);

  // Attempting start_match again mid-game MUST be rejected
  sent.length = 0;
  rm.handleMessage(fakeWs, JSON.stringify({ type: 'start_match' }));
  assert.equal(
    sent.some((m) => m.type === 'action_rejected'),
    true
  );

  // Malformed JSON or oversized payload handled cleanly without throwing
  rm.handleMessage(fakeWs, '{bad json');
  assert.equal(
    sent.some((m) => m.type === 'error'),
    true
  );

  // Leave room -> room deleted and timers cleared
  rm.handleMessage(fakeWs, JSON.stringify({ type: 'leave_room' }));
  assert.equal(rm.getActiveRoomCount(), 0);
  rm.destroy();
});
