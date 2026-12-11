import type {
  AuthoritativeMatchState,
  BotPersona,
  Chit,
  ClientGameView,
  Difficulty,
  GameMode,
  HouseRulesState,
  PassingMode,
  PlayerSeatState,
  PublicPlayerView,
  RoundRankingEntry,
  RoundSummary,
  SeatIndex,
  SoloPersonalBests,
  Topic,
} from './types';

export const FAKE_LOCK_COOLDOWN_MS = 3000;
export const FAKE_LOCK_MAX_USES_PER_ROUND = 2;
export const BAIT_WINDOW_MS = 550;
export const PILE_ON_WINDOW_MS = 2200;
export const LOCK_IMPACT_FREEZE_MS = 90;
export const SUDDEN_SPEEDUP_THRESHOLD_MS = 25000;
export const TEACHER_FREEZE_DURATION_MS = 1500;
export const REVERSE_BENCH_PASS_INTERVAL = 5;
export const FALSE_LOCK_PENALTY = 1;
export const BLUFF_BAIT_BONUS = 1;
export const BLUFF_BACKFIRE_PENALTY = 1;
export const TEACHER_CAUGHT_PENALTY = 1;
export const LOCK_STUN_MS = 1500;
export const RUSH_BEAT_DURATION_MS = 2000;
export const CLASSIC_SHAKE_THRESHOLD = 3;
export const RUSH_SHAKE_THRESHOLD = 5;
export const RANK_POINTS: [number, number, number, number] = [3, 1, 0, -1];

export function getTableShakeThreshold(passingMode: PassingMode): number {
  return passingMode === 'rush' ? RUSH_SHAKE_THRESHOLD : CLASSIC_SHAKE_THRESHOLD;
}

export const BOT_PRESETS: Array<{
  name: string;
  avatarKey: PlayerSeatState['avatarKey'];
  botPersona: NonNullable<PlayerSeatState['botPersona']>;
  botTag: string;
}> = [
  { name: 'Golu', avatarKey: 'golu', botPersona: 'speedy', botTag: 'Speedy' },
  { name: 'Priya', avatarKey: 'priya', botPersona: 'bluffer', botTag: 'Bluffer' },
  { name: 'Amit', avatarKey: 'amit', botPersona: 'calm', botTag: 'Calm' },
];

export type RngFn = () => number;

let eventCounter = 1;
function nextEventId(prefix: string): string {
  eventCounter += 1;
  return `${prefix}-${eventCounter}`;
}

export function getClockwiseNextSeat(seat: SeatIndex): SeatIndex {
  return ((seat + 1) % 4) as SeatIndex;
}

export function getNextSeatInDirection(seat: SeatIndex, direction: 1 | -1 = 1): SeatIndex {
  return ((seat + direction + 4) % 4) as SeatIndex;
}

export function createDeck(topic: Topic): Chit[] {
  const deck: Chit[] = [];
  for (const item of topic.items) {
    for (let copy = 1; copy <= 4; copy++) {
      deck.push({
        id: `${item.id}#${copy}`,
        itemId: item.id,
        label: item.label,
        iconKey: item.iconKey,
        accentColor: item.accentColor,
      });
    }
  }
  return deck;
}

export function shuffleArray<T>(items: T[], rng: RngFn = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * STRICT CONSERVATION INVARIANT:
 * Total chits across all 4 hands + inTransit MUST always equal 16,
 * with strictly 4 copies of each of the 4 topic items and zero duplicate chit IDs.
 */
export function assertConservationInvariant(
  hands: ReadonlyArray<ReadonlyArray<Chit>>,
  inTransit: ReadonlyArray<Chit>,
  topic: Topic,
  expectedExactHandSize?: number
): void {
  if (hands.length !== 4) {
    throw new Error(`Conservation invariant failed: expected 4 hands, got ${hands.length}`);
  }
  const allChits: Chit[] = [...inTransit];
  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];
    if (expectedExactHandSize !== undefined) {
      if (hand.length !== expectedExactHandSize) {
        throw new Error(
          `Conservation invariant failed: seat ${i} has ${hand.length} chits instead of ${expectedExactHandSize}`
        );
      }
    } else if (inTransit.length === 0 && (hand.length < 3 || hand.length > 5)) {
      throw new Error(
        `Conservation invariant failed: seat ${i} has invalid hand size ${hand.length} (expected 3–5)`
      );
    }
    allChits.push(...hand);
  }
  if (allChits.length !== 16) {
    throw new Error(`Conservation invariant failed: expected 16 chits total, found ${allChits.length}`);
  }
  const uniqueIds = new Set(allChits.map((c) => c.id));
  if (uniqueIds.size !== 16) {
    throw new Error(`Conservation invariant failed: duplicate chit ID detected (${uniqueIds.size}/16 unique)`);
  }
  const counts = new Map<string, number>();
  for (const item of topic.items) {
    counts.set(item.id, 0);
  }
  for (const chit of allChits) {
    if (!counts.has(chit.itemId)) {
      throw new Error(`Conservation invariant failed: unknown itemId "${chit.itemId}"`);
    }
    counts.set(chit.itemId, (counts.get(chit.itemId) ?? 0) + 1);
  }
  for (const [itemId, count] of counts.entries()) {
    if (count !== 4) {
      throw new Error(`Conservation invariant failed: item "${itemId}" has ${count} copies instead of 4`);
    }
  }
}

export function getItemCounts(hand: ReadonlyArray<Chit>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const chit of hand) {
    counts.set(chit.itemId, (counts.get(chit.itemId) ?? 0) + 1);
  }
  return counts;
}

export function getMaxMatchCount(hand: ReadonlyArray<Chit>): number {
  let max = 0;
  for (const count of getItemCounts(hand).values()) {
    if (count > max) max = count;
  }
  return max;
}

export function hasFourOfAKind(hand: ReadonlyArray<Chit>): string | null {
  for (const [itemId, count] of getItemCounts(hand).entries()) {
    if (count >= 4) return itemId;
  }
  return null;
}

export function getHighestMatchAcrossTable(
  seats: ReadonlyArray<Pick<PlayerSeatState, 'hand'>>
): number {
  let highest = 0;
  for (const seat of seats) {
    const m = getMaxMatchCount(seat.hand);
    if (m > highest) highest = m;
  }
  return highest;
}

export function dealFourHands(
  topic: Topic,
  rng: RngFn = Math.random
): [Chit[], Chit[], Chit[], Chit[]] {
  // Retry shuffle if any player is dealt an instant 4-of-a-kind at t=0
  for (let attempt = 0; attempt < 40; attempt++) {
    const deck = shuffleArray(createDeck(topic), rng);
    const hands: [Chit[], Chit[], Chit[], Chit[]] = [
      deck.slice(0, 4),
      deck.slice(4, 8),
      deck.slice(8, 12),
      deck.slice(12, 16),
    ];
    assertConservationInvariant(hands, [], topic);
    const anyoneInstantWin = hands.some((h) => hasFourOfAKind(h) !== null);
    if (!anyoneInstantWin) {
      return hands;
    }
  }
  // Deterministic non-winning fallback distribution: 1 of each item per player
  const deck = createDeck(topic);
  const hands: [Chit[], Chit[], Chit[], Chit[]] = [[], [], [], []];
  for (let i = 0; i < 4; i++) {
    for (let seat = 0; seat < 4; seat++) {
      hands[seat].push(deck[i * 4 + seat]);
    }
  }
  assertConservationInvariant(hands, [], topic);
  return hands;
}

/**
 * Pass-Back Guard:
 * A player cannot immediately pass the exact same item type they just received
 * UNLESS they already hold 3 matching chits of ANOTHER item (or every chit in their hand is that item).
 */
export function canPassChit(
  hand: ReadonlyArray<Chit>,
  chitId: string,
  lastReceivedItemId: string | null
): { allowed: boolean; reason?: string } {
  if (typeof chitId !== 'string' || chitId.length === 0) {
    return { allowed: false, reason: 'Invalid chit selection.' };
  }
  const chit = hand.find((c) => c.id === chitId);
  if (!chit) {
    return { allowed: false, reason: 'Chit is not in your hand.' };
  }
  if (!lastReceivedItemId || chit.itemId !== lastReceivedItemId) {
    return { allowed: true };
  }

  const counts = getItemCounts(hand);
  let hasThreeOfAnother = false;
  let hasAnyOtherItem = false;
  for (const [itemId, count] of counts.entries()) {
    if (itemId !== lastReceivedItemId) {
      hasAnyOtherItem = true;
      if (count >= 3) {
        hasThreeOfAnother = true;
      }
    }
  }

  if (hasThreeOfAnother || !hasAnyOtherItem) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'Pass-Back Guard: You just received this! Pass another chit unless you hold 3 of another item.',
  };
}

export function getLegalPassChits(
  hand: ReadonlyArray<Chit>,
  lastReceivedItemId: string | null
): Chit[] {
  const legal = hand.filter((c) => canPassChit(hand, c.id, lastReceivedItemId).allowed);
  return legal.length > 0 ? legal : [...hand];
}

/**
 * Fair Anti-Stalemate Bot Decision Making:
 * - Reads ONLY the bot's own hand, lastReceivedItemId, and its own last 2 passed item IDs (`recentPassedItemIds`).
 * - Never inspects other players' hands.
 * - Avoids passing the exact same spare item type twice in a row when another non-target spare is available.
 */
export function chooseBotChitToPass(
  hand: ReadonlyArray<Chit>,
  lastReceivedItemId: string | null,
  difficulty: Difficulty = 'medium',
  rng: RngFn = Math.random,
  recentPassedItemIds: ReadonlyArray<string> = []
): Chit {
  const legalChits = hand.filter((c) => canPassChit(hand, c.id, lastReceivedItemId).allowed);
  const pool = legalChits.length > 0 ? legalChits : [...hand];

  const counts = getItemCounts(hand);
  let maxCount = 0;
  for (const count of counts.values()) {
    if (count > maxCount) maxCount = count;
  }

  const topItems = Array.from(counts.entries())
    .filter(([, count]) => count === maxCount)
    .map(([itemId]) => itemId);

  const targetItem =
    difficulty === 'easy' && rng() < 0.18
      ? pool[Math.floor(rng() * pool.length)].itemId
      : topItems[Math.floor(rng() * topItems.length)];

  const nonTargetLegal = pool.filter((c) => c.itemId !== targetItem);
  if (nonTargetLegal.length > 0) {
    nonTargetLegal.sort((a, b) => (counts.get(a.itemId) ?? 0) - (counts.get(b.itemId) ?? 0));
    const lowestCount = counts.get(nonTargetLegal[0].itemId) ?? 0;
    const candidates = nonTargetLegal.filter((c) => (counts.get(c.itemId) ?? 0) === lowestCount);

    const lastPassedItem = recentPassedItemIds[recentPassedItemIds.length - 1];
    if (lastPassedItem && candidates.length > 1) {
      const freshCandidates = candidates.filter((c) => c.itemId !== lastPassedItem);
      if (freshCandidates.length > 0) {
        return freshCandidates[Math.floor(rng() * freshCandidates.length)];
      }
    }
    if (lastPassedItem) {
      const anyFreshNonTarget = nonTargetLegal.filter((c) => c.itemId !== lastPassedItem);
      if (anyFreshNonTarget.length > 0) {
        return anyFreshNonTarget[Math.floor(rng() * anyFreshNonTarget.length)];
      }
    }

    return candidates[Math.floor(rng() * candidates.length)];
  }

  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Personality-tuned bot Pile-On slap reaction jitter:
 * - Golu (speedy): 450–750ms
 * - Priya (bluffer): 600–900ms
 * - Amit (calm): 700–1,050ms
 */
export function getBotReactionDelayMs(
  difficulty: Difficulty,
  rng: RngFn = Math.random,
  persona?: PlayerSeatState['botPersona']
): number {
  const personaRanges: Record<NonNullable<PlayerSeatState['botPersona']>, [number, number]> = {
    speedy: [450, 750],
    bluffer: [600, 900],
    calm: [700, 1050],
  };

  if (persona && persona in personaRanges) {
    const [min, max] = personaRanges[persona];
    const diffShift = difficulty === 'hard' ? -25 : difficulty === 'easy' ? 35 : 0;
    const raw = min + rng() * (max - min) + diffShift;
    return Math.max(min, Math.min(max, Math.round(raw)));
  }

  const fallbackRanges: Record<Difficulty, [number, number]> = {
    easy: [700, 1050],
    medium: [600, 900],
    hard: [450, 750],
  };
  const [min, max] = fallbackRanges[difficulty];
  return Math.round(min + rng() * (max - min));
}

export function getBotPassDelayMs(
  mode: GameMode,
  difficulty: Difficulty,
  rng: RngFn = Math.random,
  persona?: PlayerSeatState['botPersona'],
  options?: { hasThreeOfAKind?: boolean; suddenSpeedUp?: boolean }
): number {
  if (mode === 'solo') {
    const baseSolo = 320 + rng() * 180;
    return Math.round(options?.suddenSpeedUp ? baseSolo * 0.78 : baseSolo);
  }
  const ranges: Record<Difficulty, [number, number]> = {
    easy: [850, 1300],
    medium: [620, 1000],
    hard: [460, 780],
  };
  const [min, max] = ranges[difficulty];
  const base = min + rng() * (max - min);
  const mult = persona === 'speedy' ? 0.74 : persona === 'calm' ? 1.12 : 1;
  let delay = base * mult;

  if (options?.hasThreeOfAKind) {
    delay += 160;
  }
  if (options?.suddenSpeedUp) {
    delay *= 0.72;
  }
  return Math.max(260, Math.round(delay));
}

export function getBotBaitProbability(
  hand: ReadonlyArray<Chit>,
  difficulty: Difficulty,
  persona?: PlayerSeatState['botPersona']
): number {
  if (hasFourOfAKind(hand) !== null) return 0;
  const maxMatch = getMaxMatchCount(hand);
  const baseThreeRate =
    persona === 'speedy'
      ? 0.45
      : persona === 'calm'
        ? 0.15
        : 0.25;
  const diffMult = difficulty === 'easy' ? 1.12 : difficulty === 'hard' ? 0.88 : 1;
  if (maxMatch === 3) {
    return Math.min(0.65, baseThreeRate * diffMult);
  }
  if (maxMatch === 2) {
    return Math.min(0.25, baseThreeRate * 0.35 * diffMult);
  }
  return 0;
}

export function shouldBotFallForBluff(
  hand: ReadonlyArray<Chit>,
  difficulty: Difficulty,
  rng: RngFn = Math.random,
  persona?: PlayerSeatState['botPersona']
): boolean {
  const prob = getBotBaitProbability(hand, difficulty, persona);
  return prob > 0 && rng() < prob;
}

export function shouldBotTriggerBluff(
  seat: Pick<PlayerSeatState, 'hand' | 'fakeLockUsesLeft' | 'fakeLockCooldownUntil' | 'botPersona'>,
  difficulty: Difficulty,
  now: number = Date.now(),
  rng: RngFn = Math.random
): boolean {
  const isBluffer = seat.botPersona === 'bluffer';
  if (difficulty === 'easy' && !isBluffer) return false;
  if (seat.fakeLockUsesLeft <= 0 || now < seat.fakeLockCooldownUntil) return false;
  if (hasFourOfAKind(seat.hand) !== null) return false;
  const maxMatch = getMaxMatchCount(seat.hand);
  if (maxMatch < 3 && !(isBluffer && maxMatch === 2 && difficulty !== 'easy')) return false;
  const baseChance = difficulty === 'hard' ? 0.28 : difficulty === 'medium' ? 0.18 : 0.1;
  const chance = isBluffer ? Math.min(0.42, baseChance + 0.14) : seat.botPersona === 'calm' ? baseChance * 0.55 : baseChance;
  return rng() < chance;
}

export function createInitialSeats(
  mode: GameMode,
  playerName: string
): [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState] {
  const cleanName = playerName.trim() || 'You';
  const makeSeat = (
    seatIndex: SeatIndex,
    id: string,
    name: string,
    avatarKey: PlayerSeatState['avatarKey'],
    isBot: boolean,
    isHost = false,
    botPersona?: PlayerSeatState['botPersona'],
    botTag?: string
  ): PlayerSeatState => ({
    seatIndex,
    id,
    name,
    avatarKey,
    isBot,
    botPersona,
    botTag,
    isHost,
    connected: true,
    score: 0,
    roundScore: 0,
    hand: [],
    lastReceivedItemId: null,
    lastReceivedChitId: null,
    lastReceivedAt: 0,
    lastPassedSlotIndex: null,
    recentPassedItemIds: [],
    queuedChitId: null,
    fakeLockUsesLeft: FAKE_LOCK_MAX_USES_PER_ROUND,
    fakeLockCooldownUntil: 0,
    lockStunUntil: 0,
    falseLocksThisRound: 0,
    slapTimeMs: null,
    roundsWon: 0,
    winStreak: 0,
    bluffsLanded: 0,
    baitedBotPersonas: [],
    fastestSlapMs: null,
  });

  if (mode === 'solo') {
    return [
      makeSeat(0, 'human-0', cleanName, 'you', false, true),
      makeSeat(1, 'bot-1', 'Auto Seat A', 'golu', true, false, 'speedy', 'Speedy'),
      makeSeat(2, 'bot-2', 'Auto Seat B', 'priya', true, false, 'bluffer', 'Bluffer'),
      makeSeat(3, 'bot-3', 'Auto Seat C', 'amit', true, false, 'calm', 'Calm'),
    ];
  }

  return [
    makeSeat(0, 'human-0', cleanName, 'you', false, true),
    makeSeat(1, 'bot-1', BOT_PRESETS[0].name, BOT_PRESETS[0].avatarKey, true, false, BOT_PRESETS[0].botPersona, BOT_PRESETS[0].botTag),
    makeSeat(2, 'bot-2', BOT_PRESETS[1].name, BOT_PRESETS[1].avatarKey, true, false, BOT_PRESETS[1].botPersona, BOT_PRESETS[1].botTag),
    makeSeat(3, 'bot-3', BOT_PRESETS[2].name, BOT_PRESETS[2].avatarKey, true, false, BOT_PRESETS[2].botPersona, BOT_PRESETS[2].botTag),
  ];
}

export function createMatchState(params: {
  mode: GameMode;
  topic: Topic;
  passingMode: PassingMode;
  difficulty: Difficulty;
  totalRounds: number;
  playerName?: string;
  roomCode?: string | null;
  fillWithBots?: boolean;
  houseRules?: HouseRulesState;
  startImmediately?: boolean;
  now?: number;
  rng?: RngFn;
}): AuthoritativeMatchState {
  const now = params.now ?? Date.now();
  const seats = createInitialSeats(params.mode, params.playerName ?? 'You');

  const state: AuthoritativeMatchState = {
    mode: params.mode,
    roomCode: params.roomCode ?? null,
    phase: params.startImmediately === false ? 'lobby' : 'playing',
    topic: params.topic,
    passingMode: params.passingMode,
    difficulty: params.difficulty,
    totalRounds: params.mode === 'solo' ? 5 : params.totalRounds,
    currentRound: 1,
    fillWithBots: params.fillWithBots ?? true,
    houseRules: params.houseRules ?? { teachersComing: false, reverseBench: false },
    passDirection: 1,
    totalPassesInRound: 0,
    teacherFreezeUntil: 0,
    teacherFreezeTriggeredThisRound: false,
    teacherPenaltiesThisRound: 0,
    seats,
    activeTurnSeat: 0,
    passesInCurrentRotation: 0,
    rotationsWithoutProgress: 0,
    highestMatchCountSeen: 0,
    inTransit: [],
    rushBeatEndsAt: now + RUSH_BEAT_DURATION_MS,
    roundStartedAt: now,
    lockWinnerSeat: null,
    lockOpenedAt: null,
    pileOnEndsAt: null,
    activeBluff: null,
    lastStamp: null,
    lastPassAnimation: null,
    roundSummary: null,
    log: [],
    soloTotalMs: 0,
    soloRoundTimesMs: [],
    soloFalseLocks: 0,
    soloBestSlapMs: null,
  };

  if (params.startImmediately !== false) {
    return startNewRound(state, 1, now, params.rng);
  }
  return state;
}

function appendLog(
  log: AuthoritativeMatchState['log'],
  text: string,
  tone: AuthoritativeMatchState['log'][number]['tone'],
  now: number
): AuthoritativeMatchState['log'] {
  const entry = { id: nextEventId('log'), text, tone, createdAt: now };
  return [entry, ...log].slice(0, 14);
}

export function startNewRound(
  state: AuthoritativeMatchState,
  roundNumber: number,
  now: number = Date.now(),
  rng: RngFn = Math.random
): AuthoritativeMatchState {
  const dealtHands = dealFourHands(state.topic, rng);
  const startingSeat = ((roundNumber - 1) % 4) as SeatIndex;

  const seats = state.seats.map((seat, idx) => ({
    ...seat,
    hand: dealtHands[idx],
    roundScore: 0,
    lastReceivedItemId: null,
    lastReceivedChitId: null,
    lastReceivedAt: 0,
    lastPassedSlotIndex: null,
    recentPassedItemIds: [],
    queuedChitId: null,
    fakeLockUsesLeft: FAKE_LOCK_MAX_USES_PER_ROUND,
    fakeLockCooldownUntil: 0,
    lockStunUntil: 0,
    falseLocksThisRound: 0,
    slapTimeMs: null,
  })) as unknown as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  assertConservationInvariant(
    seats.map((s) => s.hand),
    [],
    state.topic,
    4
  );

  const highestMatchCountSeen = getHighestMatchAcrossTable(seats);

  return {
    ...state,
    phase: 'playing',
    currentRound: roundNumber,
    passDirection: 1,
    totalPassesInRound: 0,
    teacherFreezeUntil: 0,
    teacherFreezeTriggeredThisRound: false,
    teacherPenaltiesThisRound: 0,
    seats,
    activeTurnSeat: state.mode === 'solo' ? 0 : startingSeat,
    passesInCurrentRotation: 0,
    rotationsWithoutProgress: 0,
    highestMatchCountSeen,
    inTransit: [],
    rushBeatEndsAt: now + RUSH_BEAT_DURATION_MS,
    roundStartedAt: now,
    lockWinnerSeat: null,
    lockOpenedAt: null,
    pileOnEndsAt: null,
    activeBluff: null,
    lastStamp: null,
    lastPassAnimation: null,
    roundSummary: null,
    log: appendLog(
      state.log,
      `Round ${roundNumber} dealt — ${state.topic.title}!`,
      'neutral',
      now
    ),
  };
}

/**
 * Classroom House Rule 1: "Teacher's Coming!"
 * Once per round, flashes a sudden "SHHH! TEACHER!" stamp for 1.5s.
 * Tapping or passing during the 1.5s freeze costs -1 point (floor 0).
 */
export function triggerTeacherFreeze(
  state: AuthoritativeMatchState,
  now: number = Date.now()
): AuthoritativeMatchState {
  if (
    state.phase !== 'playing' ||
    !state.houseRules?.teachersComing ||
    state.teacherFreezeTriggeredThisRound
  ) {
    return state;
  }

  return {
    ...state,
    teacherFreezeUntil: now + TEACHER_FREEZE_DURATION_MS,
    teacherFreezeTriggeredThisRound: true,
    lastStamp: {
      id: nextEventId('stamp'),
      type: 'teacher_freeze',
      seatIndex: null,
      text: 'SHHH! TEACHER!',
      createdAt: now,
    },
    log: appendLog(
      state.log,
      '🤫 SHHH! TEACHER IS LOOKING! Freeze for 1.5s (-1 pt if caught moving)!',
      'alert',
      now
    ),
  };
}

export function applyTeacherFreezePenaltyIfActive(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  now: number
): { caught: boolean; state: AuthoritativeMatchState } {
  if (state.phase !== 'playing' || now >= state.teacherFreezeUntil) {
    return { caught: false, state };
  }

  const seat = state.seats[seatIndex];
  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIndex
      ? {
          ...s,
          score: Math.max(0, s.score - TEACHER_CAUGHT_PENALTY),
          roundScore: s.roundScore - TEACHER_CAUGHT_PENALTY,
        }
      : s
  ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  return {
    caught: true,
    state: {
      ...state,
      seats: nextSeats,
      teacherPenaltiesThisRound:
        seatIndex === 0 ? state.teacherPenaltiesThisRound + 1 : state.teacherPenaltiesThisRound,
      lastStamp: {
        id: nextEventId('stamp'),
        type: 'teacher_caught',
        seatIndex,
        text: `CAUGHT! -${TEACHER_CAUGHT_PENALTY}`,
        createdAt: now,
      },
      log: appendLog(
        state.log,
        `${seat.name} moved while Teacher was looking! (-${TEACHER_CAUGHT_PENALTY})`,
        'alert',
        now
      ),
    },
  };
}

function getNonMajorityIndices(hand: ReadonlyArray<Chit>): number[] {
  const counts = getItemCounts(hand);
  let maxCount = 0;
  for (const c of counts.values()) {
    if (c > maxCount) maxCount = c;
  }
  if (maxCount >= 2) {
    const nonMajorityIndices: number[] = [];
    for (let i = 0; i < hand.length; i++) {
      if ((counts.get(hand[i].itemId) ?? 0) < maxCount) {
        nonMajorityIndices.push(i);
      }
    }
    if (nonMajorityIndices.length > 0) {
      return nonMajorityIndices;
    }
  }
  return hand.map((_, idx) => idx);
}

function pickTableShakeSwapPair(
  aHand: ReadonlyArray<Chit>,
  bHand: ReadonlyArray<Chit>,
  rng: RngFn
): [number, number] {
  const aNonMaj = getNonMajorityIndices(aHand);
  const bNonMaj = getNonMajorityIndices(bHand);

  const nonMajDiffPairs: Array<[number, number]> = [];
  for (const iA of aNonMaj) {
    for (const iB of bNonMaj) {
      if (aHand[iA].itemId !== bHand[iB].itemId) {
        nonMajDiffPairs.push([iA, iB]);
      }
    }
  }
  if (nonMajDiffPairs.length > 0) {
    return nonMajDiffPairs[Math.floor(rng() * nonMajDiffPairs.length)];
  }

  const anyDiffPairs: Array<[number, number]> = [];
  for (let iA = 0; iA < aHand.length; iA++) {
    for (let iB = 0; iB < bHand.length; iB++) {
      if (aHand[iA].itemId !== bHand[iB].itemId) {
        anyDiffPairs.push([iA, iB]);
      }
    }
  }
  if (anyDiffPairs.length > 0) {
    return anyDiffPairs[Math.floor(rng() * anyDiffPairs.length)];
  }

  return [
    aNonMaj[Math.floor(rng() * aNonMaj.length)],
    bNonMaj[Math.floor(rng() * bNonMaj.length)],
  ];
}

export function performTableShake(
  state: AuthoritativeMatchState,
  now: number = Date.now(),
  rng: RngFn = Math.random
): AuthoritativeMatchState {
  const nextSeats = state.seats.map((s) => ({
    ...s,
    hand: [...s.hand],
    lastReceivedItemId: null,
    lastReceivedChitId: null,
    lastPassedSlotIndex: null,
    queuedChitId: null,
  })) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  const swapPair = (aIdx: SeatIndex, bIdx: SeatIndex) => {
    const aHand = nextSeats[aIdx].hand;
    const bHand = nextSeats[bIdx].hand;
    if (aHand.length === 0 || bHand.length === 0) return;
    const [iA, iB] = pickTableShakeSwapPair(aHand, bHand, rng);
    const temp = aHand[iA];
    aHand[iA] = bHand[iB];
    bHand[iB] = temp;
  };

  swapPair(0, 2);
  swapPair(1, 3);

  const allFourSized = nextSeats.every((s) => s.hand.length === 4);
  assertConservationInvariant(
    nextSeats.map((s) => s.hand),
    [],
    state.topic,
    allFourSized ? 4 : undefined
  );

  const newHighest = getHighestMatchAcrossTable(nextSeats);

  return {
    ...state,
    seats: nextSeats,
    passesInCurrentRotation: 0,
    rotationsWithoutProgress: 0,
    highestMatchCountSeen: newHighest,
    activeBluff: null,
    lastStamp: {
      id: nextEventId('stamp'),
      type: 'table_shake',
      seatIndex: null,
      text: 'TABLE SHAKE!',
      createdAt: now,
    },
    log: appendLog(
      state.log,
      'TABLE SHAKE! Deadlock broken — opposite seats swapped non-majority chits!',
      'blue',
      now
    ),
  };
}

function evaluateRotationProgress(
  state: AuthoritativeMatchState,
  now: number,
  rng: RngFn
): AuthoritativeMatchState {
  if (state.phase !== 'playing') return state;
  const currentHighest = getHighestMatchAcrossTable(state.seats);
  if (currentHighest > state.highestMatchCountSeen) {
    return {
      ...state,
      highestMatchCountSeen: currentHighest,
      rotationsWithoutProgress: 0,
    };
  }
  const nextStalled = state.rotationsWithoutProgress + 1;
  const updated: AuthoritativeMatchState = {
    ...state,
    rotationsWithoutProgress: nextStalled,
  };
  const threshold = getTableShakeThreshold(state.passingMode);
  if (nextStalled >= threshold) {
    return performTableShake(updated, now, rng);
  }
  return updated;
}

/**
 * Classic Turn-Based Relay Pass:
 * Active seat passes 1 unwanted chit in `state.passDirection` (1 = clockwise, -1 = counter-clockwise).
 * If Classroom House Rule "Reverse Bench" is enabled, every 5 passes flips `passDirection`.
 */
export function passChitClassic(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  chitId: string,
  now: number = Date.now(),
  rng: RngFn = Math.random
): { ok: true; state: AuthoritativeMatchState } | { ok: false; reason: string } {
  if (state.phase !== 'playing') {
    return { ok: false, reason: 'Round is not active.' };
  }
  if (state.passingMode !== 'classic') {
    return { ok: false, reason: 'Not in Classic Turn-Based mode.' };
  }
  if (state.activeTurnSeat !== seatIndex) {
    return { ok: false, reason: 'Wait for your turn to pass.' };
  }

  // Classroom House Rule: Teacher's Coming! freeze check
  const freezeCheck = applyTeacherFreezePenaltyIfActive(state, seatIndex, now);
  if (freezeCheck.caught) {
    return { ok: true, state: freezeCheck.state };
  }

  const fromSeat = state.seats[seatIndex];
  const check = canPassChit(fromSeat.hand, chitId, fromSeat.lastReceivedItemId);
  if (!check.allowed) {
    return { ok: false, reason: check.reason ?? 'Cannot pass this chit right now.' };
  }

  const chitIdx = fromSeat.hand.findIndex((c) => c.id === chitId);
  const movingChit = fromSeat.hand[chitIdx];
  const currentDirection = state.passDirection ?? 1;
  const toSeatIndex = getNextSeatInDirection(seatIndex, currentDirection);

  const nextSeats = state.seats.map((s) => ({
    ...s,
    hand: [...s.hand],
    recentPassedItemIds: [...s.recentPassedItemIds],
  })) as [
    PlayerSeatState,
    PlayerSeatState,
    PlayerSeatState,
    PlayerSeatState,
  ];

  // Remove from sender and record vacated slot index + anti-stalemate recentPassedItemIds
  nextSeats[seatIndex].hand.splice(chitIdx, 1);
  nextSeats[seatIndex].lastReceivedItemId = null;
  nextSeats[seatIndex].lastReceivedChitId = null;
  nextSeats[seatIndex].lastPassedSlotIndex = chitIdx;
  nextSeats[seatIndex].recentPassedItemIds = [
    ...nextSeats[seatIndex].recentPassedItemIds,
    movingChit.itemId,
  ].slice(-2);

  // Place incoming chit directly into receiver's vacated slot if available
  const receiverVacatedSlot = nextSeats[toSeatIndex].lastPassedSlotIndex;
  if (
    receiverVacatedSlot !== null &&
    receiverVacatedSlot >= 0 &&
    receiverVacatedSlot <= nextSeats[toSeatIndex].hand.length
  ) {
    nextSeats[toSeatIndex].hand.splice(receiverVacatedSlot, 0, movingChit);
    nextSeats[toSeatIndex].lastPassedSlotIndex = null;
  } else {
    nextSeats[toSeatIndex].hand.push(movingChit);
  }
  nextSeats[toSeatIndex].lastReceivedItemId = movingChit.itemId;
  nextSeats[toSeatIndex].lastReceivedChitId = movingChit.id;
  nextSeats[toSeatIndex].lastReceivedAt = now;

  assertConservationInvariant(
    nextSeats.map((s) => s.hand),
    [],
    state.topic
  );

  const nextPassesCount = state.passesInCurrentRotation + 1;
  const completedFullRotation = nextPassesCount >= 4;
  const nextTotalPasses = (state.totalPassesInRound ?? 0) + 1;

  // Classroom House Rule 2: "Reverse Bench" flips pass direction every 5 passes!
  const shouldFlipDirection =
    Boolean(state.houseRules?.reverseBench) &&
    nextTotalPasses > 0 &&
    nextTotalPasses % REVERSE_BENCH_PASS_INTERVAL === 0;
  const nextDirection: 1 | -1 = shouldFlipDirection
    ? currentDirection === 1
      ? -1
      : 1
    : currentDirection;

  let nextState: AuthoritativeMatchState = {
    ...state,
    seats: nextSeats,
    activeTurnSeat: toSeatIndex,
    passDirection: nextDirection,
    totalPassesInRound: nextTotalPasses,
    passesInCurrentRotation: completedFullRotation ? 0 : nextPassesCount,
    lastStamp: shouldFlipDirection
      ? {
          id: nextEventId('stamp'),
          type: 'reverse_bench',
          seatIndex: null,
          text: nextDirection === -1 ? 'REVERSE BENCH! ↺' : 'CLOCKWISE BENCH! ↻',
          createdAt: now,
        }
      : state.lastStamp,
    log: shouldFlipDirection
      ? appendLog(
          state.log,
          `REVERSE BENCH! Passing direction flipped to ${nextDirection === -1 ? 'Counter-Clockwise ↺' : 'Clockwise ↻'}!`,
          'blue',
          now
        )
      : state.log,
    lastPassAnimation: {
      id: nextEventId('pass'),
      passes: [{ fromSeat: seatIndex, toSeat: toSeatIndex }],
      createdAt: now,
    },
  };

  if (completedFullRotation) {
    nextState = evaluateRotationProgress(nextState, now, rng);
  }

  return { ok: true, state: nextState };
}

/**
 * Fast Simultaneous Rush: Queue a chit before the 2.0s stopwatch hits 0.0s.
 */
export function queueChitRush(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  chitId: string,
  now: number = Date.now()
): { ok: true; state: AuthoritativeMatchState } | { ok: false; reason: string } {
  if (state.phase !== 'playing') {
    return { ok: false, reason: 'Round is not active.' };
  }
  if (state.passingMode !== 'rush') {
    return { ok: false, reason: 'Not in Fast Simultaneous Rush mode.' };
  }

  // Classroom House Rule: Teacher's Coming! freeze check
  const freezeCheck = applyTeacherFreezePenaltyIfActive(state, seatIndex, now);
  if (freezeCheck.caught) {
    return { ok: true, state: freezeCheck.state };
  }

  const seat = state.seats[seatIndex];
  const check = canPassChit(seat.hand, chitId, seat.lastReceivedItemId);
  if (!check.allowed) {
    return { ok: false, reason: check.reason ?? 'Cannot pass this chit right now.' };
  }

  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIndex ? { ...s, queuedChitId: chitId } : s
  ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  return {
    ok: true,
    state: {
      ...state,
      seats: nextSeats,
    },
  };
}

/**
 * Fast Simultaneous Rush: At 0.0s, all 4 players pass their queued chit in `passDirection` simultaneously.
 */
export function resolveSimultaneousRushBeat(
  state: AuthoritativeMatchState,
  now: number = Date.now(),
  rng: RngFn = Math.random
): AuthoritativeMatchState {
  if (state.phase !== 'playing' || state.passingMode !== 'rush') {
    return state;
  }

  // During Teacher's Coming! freeze, hold the Rush beat until the 1.5s freeze finishes
  if (now < state.teacherFreezeUntil) {
    return {
      ...state,
      rushBeatEndsAt: state.teacherFreezeUntil + 600,
    };
  }

  const nextSeats = state.seats.map((s) => ({
    ...s,
    hand: [...s.hand],
    recentPassedItemIds: [...s.recentPassedItemIds],
  })) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  const outgoing: [Chit, Chit, Chit, Chit] = [null!, null!, null!, null!];
  const vacatedSlots: [number, number, number, number] = [0, 0, 0, 0];

  for (let i = 0; i < 4; i++) {
    const seat = nextSeats[i];
    let chosen: Chit | undefined;
    if (seat.queuedChitId) {
      const check = canPassChit(seat.hand, seat.queuedChitId, seat.lastReceivedItemId);
      if (check.allowed) {
        chosen = seat.hand.find((c) => c.id === seat.queuedChitId);
      }
    }
    if (!chosen) {
      chosen = chooseBotChitToPass(
        seat.hand,
        seat.lastReceivedItemId,
        state.difficulty,
        rng,
        seat.recentPassedItemIds
      );
    }
    const idx = seat.hand.findIndex((c) => c.id === chosen!.id);
    vacatedSlots[i] = idx;
    const [removed] = seat.hand.splice(idx, 1);
    outgoing[i] = removed;
    seat.queuedChitId = null;
    seat.recentPassedItemIds = [...seat.recentPassedItemIds, removed.itemId].slice(-2);
  }

  assertConservationInvariant(
    nextSeats.map((s) => s.hand),
    outgoing,
    state.topic
  );

  const currentDirection = state.passDirection ?? 1;
  const passPairs: Array<{ fromSeat: SeatIndex; toSeat: SeatIndex }> = [];
  for (let i = 0; i < 4; i++) {
    const fromSeat = i as SeatIndex;
    const toSeat = getNextSeatInDirection(fromSeat, currentDirection);
    passPairs.push({ fromSeat, toSeat });
    const targetSlot = Math.max(0, Math.min(vacatedSlots[toSeat], nextSeats[toSeat].hand.length));
    nextSeats[toSeat].hand.splice(targetSlot, 0, outgoing[i]);
    nextSeats[toSeat].lastReceivedItemId = outgoing[i].itemId;
    nextSeats[toSeat].lastReceivedChitId = outgoing[i].id;
    nextSeats[toSeat].lastReceivedAt = now;
    nextSeats[toSeat].lastPassedSlotIndex = null;
  }

  assertConservationInvariant(
    nextSeats.map((s) => s.hand),
    [],
    state.topic,
    4
  );

  const prevTotal = state.totalPassesInRound ?? 0;
  const nextTotalPasses = prevTotal + 4;
  const crossedFiveInterval =
    Boolean(state.houseRules?.reverseBench) &&
    Math.floor(nextTotalPasses / REVERSE_BENCH_PASS_INTERVAL) >
      Math.floor(prevTotal / REVERSE_BENCH_PASS_INTERVAL);
  const nextDirection: 1 | -1 = crossedFiveInterval
    ? currentDirection === 1
      ? -1
      : 1
    : currentDirection;

  // Sudden Speed-Up after 25s: Rush beat tightens from 2.0s to 1.6s
  const roundAgeMs = Math.max(0, now - state.roundStartedAt);
  const beatDuration =
    roundAgeMs >= SUDDEN_SPEEDUP_THRESHOLD_MS
      ? Math.round(RUSH_BEAT_DURATION_MS * 0.8)
      : RUSH_BEAT_DURATION_MS;

  let nextState: AuthoritativeMatchState = {
    ...state,
    seats: nextSeats,
    passDirection: nextDirection,
    totalPassesInRound: nextTotalPasses,
    rushBeatEndsAt: now + beatDuration,
    lastStamp: crossedFiveInterval
      ? {
          id: nextEventId('stamp'),
          type: 'reverse_bench',
          seatIndex: null,
          text: nextDirection === -1 ? 'REVERSE BENCH! ↺' : 'CLOCKWISE BENCH! ↻',
          createdAt: now,
        }
      : state.lastStamp,
    lastPassAnimation: {
      id: nextEventId('pass'),
      passes: passPairs,
      createdAt: now,
    },
  };

  nextState = evaluateRotationProgress(nextState, now, rng);
  return nextState;
}

/**
 * Trigger FAKE LOCK! (Bluff Button):
 * - 550ms bait window (`BAIT_WINDOW_MS`)
 * - 3.0s cooldown (`FAKE_LOCK_COOLDOWN_MS`), max 2 uses per round per player
 * - If nobody falls for the bluff within 550ms, `resolveExpiredBluff` applies BLUFF FAILED! -1 (floored at 0)
 */
export function triggerFakeLock(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  now: number = Date.now()
): { ok: true; state: AuthoritativeMatchState } | { ok: false; reason: string } {
  if (state.phase !== 'playing') {
    return { ok: false, reason: 'Can only bluff during active passing.' };
  }

  const freezeCheck = applyTeacherFreezePenaltyIfActive(state, seatIndex, now);
  if (freezeCheck.caught) {
    return { ok: true, state: freezeCheck.state };
  }

  const seat = state.seats[seatIndex];
  if (now < seat.lockStunUntil) {
    const stunSec = ((seat.lockStunUntil - now) / 1000).toFixed(1);
    return { ok: false, reason: `Stunned for ${stunSec}s — recover before bluffing.` };
  }
  if (seat.fakeLockUsesLeft <= 0) {
    return { ok: false, reason: 'No Fake Lock bluffs left this round (max 2).' };
  }
  if (now < seat.fakeLockCooldownUntil) {
    const remainingSec = ((seat.fakeLockCooldownUntil - now) / 1000).toFixed(1);
    return { ok: false, reason: `Bluff cooling down (${remainingSec}s).` };
  }
  if (state.activeBluff !== null && now <= state.activeBluff.expiresAt) {
    return { ok: false, reason: 'A bluff lunge is already in motion!' };
  }

  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIndex
      ? {
          ...s,
          fakeLockUsesLeft: s.fakeLockUsesLeft - 1,
          fakeLockCooldownUntil: now + FAKE_LOCK_COOLDOWN_MS,
        }
      : s
  ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  return {
    ok: true,
    state: {
      ...state,
      seats: nextSeats,
      activeBluff: {
        bySeat: seatIndex,
        triggeredAt: now,
        expiresAt: now + BAIT_WINDOW_MS,
        baitedCount: 0,
      },
      lastStamp: {
        id: nextEventId('stamp'),
        type: 'bluff_lunge',
        seatIndex,
        text: `${seat.name} lunged!`,
        createdAt: now,
      },
      log: appendLog(
        state.log,
        `${seat.name} lunged toward the center... (Bluff?)`,
        'neutral',
        now
      ),
    },
  };
}

/**
 * Resolves an expired 550ms bluff window:
 * - If `baitedCount === 0` (nobody fell for the bluff), the bluffer suffers a backfire:
 *   `-1` point (floored at 0), a `3.0s` cooldown on FAKE LOCK!, and a `'BLUFF FAILED! -1'` stamp.
 */
export function resolveExpiredBluff(
  state: AuthoritativeMatchState,
  now: number = Date.now()
): { backfired: boolean; state: AuthoritativeMatchState } {
  const bluff = state.activeBluff;
  if (!bluff || state.phase !== 'playing' || now < bluff.expiresAt) {
    return { backfired: false, state };
  }

  if (bluff.baitedCount > 0) {
    return {
      backfired: false,
      state: {
        ...state,
        activeBluff: null,
      },
    };
  }

  const blufferSeat = state.seats[bluff.bySeat];
  const nextSeats = state.seats.map((s, idx) => {
    if (idx !== bluff.bySeat) return s;
    const newScore = Math.max(0, s.score - BLUFF_BACKFIRE_PENALTY);
    return {
      ...s,
      score: newScore,
      roundScore: s.roundScore - BLUFF_BACKFIRE_PENALTY,
      fakeLockCooldownUntil: Math.max(s.fakeLockCooldownUntil, now + FAKE_LOCK_COOLDOWN_MS),
    };
  }) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  return {
    backfired: true,
    state: {
      ...state,
      seats: nextSeats,
      activeBluff: null,
      lastStamp: {
        id: nextEventId('stamp'),
        type: 'bluff_failed',
        seatIndex: bluff.bySeat,
        text: `BLUFF FAILED! -${BLUFF_BACKFIRE_PENALTY}`,
        createdAt: now,
      },
      log: appendLog(
        state.log,
        `${blufferSeat.name}'s FAKE LOCK! backfired — nobody fell for it! (-${BLUFF_BACKFIRE_PENALTY})`,
        'alert',
        now
      ),
    },
  };
}

export function validateLatencyFairReactionMs(
  reportedMs: number,
  serverElapsedMs: number,
  clientPingMs: number
): number {
  const safePing = Math.max(0, Math.min(clientPingMs, 1500));
  const clampedServer = Math.max(80, Math.round(serverElapsedMs));

  if (!Number.isFinite(reportedMs) || reportedMs < 60) {
    return clampedServer;
  }

  const expectedLocal = Math.max(60, clampedServer - safePing * 0.5);
  const tolerance = Math.max(180, safePing * 0.65);

  if (Math.abs(reportedMs - expectedLocal) <= tolerance) {
    return Math.round(reportedMs);
  }
  if (reportedMs < expectedLocal - tolerance) {
    return Math.round(Math.max(80, expectedLocal - tolerance * 0.5));
  }
  return Math.round(Math.min(reportedMs, clampedServer));
}

export function finalizeRoundFromSlaps(
  state: AuthoritativeMatchState,
  now: number = Date.now()
): AuthoritativeMatchState {
  if (state.lockWinnerSeat === null) return state;

  const winnerSeatIdx = state.lockWinnerSeat;
  const winnerSeat = state.seats[winnerSeatIdx];
  const winningItemId = hasFourOfAKind(winnerSeat.hand) ?? winnerSeat.hand[0]?.itemId ?? '';
  const winningItem = state.topic.items.find((it) => it.id === winningItemId);
  const winnerChits = winnerSeat.hand.filter((c) => c.itemId === winningItemId).slice(0, 4);

  const otherSeats = state.seats
    .filter((s) => s.seatIndex !== winnerSeatIdx)
    .sort((a, b) => (a.slapTimeMs ?? PILE_ON_WINDOW_MS + 1000) - (b.slapTimeMs ?? PILE_ON_WINDOW_MS + 1000));

  const orderedSeats = [winnerSeat, ...otherSeats];
  const roundPointsBySeat = new Map<SeatIndex, number>();
  const reactionBySeat = new Map<SeatIndex, number>();
  const missedBySeat = new Map<SeatIndex, boolean>();

  orderedSeats.forEach((seat, idx) => {
    const pts = RANK_POINTS[idx];
    const missed = idx > 0 && (seat.slapTimeMs === null || seat.slapTimeMs > PILE_ON_WINDOW_MS);
    roundPointsBySeat.set(seat.seatIndex, pts);
    reactionBySeat.set(
      seat.seatIndex,
      idx === 0 ? 0 : (seat.slapTimeMs ?? PILE_ON_WINDOW_MS)
    );
    missedBySeat.set(seat.seatIndex, missed);
  });

  const nextSeats = state.seats.map((seat) => {
    const earned = roundPointsBySeat.get(seat.seatIndex) ?? 0;
    const isWinner = seat.seatIndex === winnerSeatIdx;
    const mySlap = seat.slapTimeMs;
    const validReactionSlap =
      !isWinner && mySlap !== null && mySlap > 0 && mySlap <= PILE_ON_WINDOW_MS;
    const fastestSlapMs = validReactionSlap
      ? seat.fastestSlapMs === null
        ? mySlap
        : Math.min(seat.fastestSlapMs, mySlap)
      : seat.fastestSlapMs;

    return {
      ...seat,
      roundScore: seat.roundScore + earned,
      score: Math.max(0, seat.score + earned),
      roundsWon: isWinner ? seat.roundsWon + 1 : seat.roundsWon,
      winStreak: isWinner ? seat.winStreak + 1 : 0,
      fastestSlapMs,
    };
  }) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  const rankings: RoundRankingEntry[] = orderedSeats.map((seat, idx) => {
    const updated = nextSeats[seat.seatIndex];
    const rank = (idx + 1) as 1 | 2 | 3 | 4;
    const missed = Boolean(missedBySeat.get(seat.seatIndex)) || rank === 4;
    const statusLabel: RoundRankingEntry['statusLabel'] =
      rank === 1 ? 'LOCK!' : rank === 4 || missed ? 'MISSED!' : 'Safe';
    return {
      rank,
      seatIndex: seat.seatIndex,
      name: seat.name,
      isBot: seat.isBot,
      reactionMs: reactionBySeat.get(seat.seatIndex) ?? 0,
      roundPoints: updated.roundScore,
      totalScore: updated.score,
      missed,
      statusLabel,
    };
  });

  const roundDurationMs = Math.max(100, (state.lockOpenedAt ?? now) - state.roundStartedAt);
  const summary: RoundSummary = {
    roundNumber: state.currentRound,
    winnerSeat: winnerSeatIdx,
    winnerName: winnerSeat.name,
    winningItemId,
    winningItemLabel: winningItem?.label ?? winnerChits[0]?.label ?? 'Match',
    winnerChits,
    rankings,
    roundDurationMs,
  };

  let soloTotalMs = state.soloTotalMs;
  let soloRoundTimesMs = [...state.soloRoundTimesMs];
  let soloBestSlapMs = state.soloBestSlapMs;
  if (state.mode === 'solo') {
    soloTotalMs += roundDurationMs;
    soloRoundTimesMs.push(roundDurationMs);
    const humanSlap = nextSeats[0].slapTimeMs;
    if (humanSlap !== null && humanSlap > 0) {
      soloBestSlapMs =
        soloBestSlapMs === null ? humanSlap : Math.min(soloBestSlapMs, humanSlap);
    }
  }

  const isLastRound = state.currentRound >= state.totalRounds;

  return {
    ...state,
    phase: isLastRound ? 'match_end' : 'round_end',
    seats: nextSeats,
    roundSummary: summary,
    soloTotalMs,
    soloRoundTimesMs,
    soloBestSlapMs,
    log: appendLog(
      state.log,
      `${winnerSeat.name} won Round ${state.currentRound} with 4× ${summary.winningItemLabel}!`,
      'win',
      now
    ),
  };
}

/**
 * Player taps the LOCK! button during 'playing'.
 * - If Teacher's Coming! freeze is active: applies -1 pt penalty (floor 0).
 * - If they hold 4 matching chits: opens the 2.2s Pile-On 'THAP!' race!
 * - If not: deducts 1 pt (floor 0), stamps BAITED! -1 (if active rival bluff within 550ms) or FALSE LOCK! -1.
 */
export function pressLockButton(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  now: number = Date.now()
): {
  outcome: 'valid_lock' | 'false_lock' | 'baited' | 'ignored';
  state: AuthoritativeMatchState;
} {
  if (state.phase !== 'playing') {
    return { outcome: 'ignored', state };
  }

  // Classroom House Rule: Teacher's Coming! freeze check
  const freezeCheck = applyTeacherFreezePenaltyIfActive(state, seatIndex, now);
  if (freezeCheck.caught) {
    return { outcome: 'false_lock', state: freezeCheck.state };
  }

  const seat = state.seats[seatIndex];
  const matchedItemId = hasFourOfAKind(seat.hand);

  if (matchedItemId !== null) {
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIndex ? { ...s, slapTimeMs: 0 } : { ...s, slapTimeMs: null }
    ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

    const lockedState: AuthoritativeMatchState = {
      ...state,
      phase: 'slap_open',
      seats: nextSeats,
      lockWinnerSeat: seatIndex,
      lockOpenedAt: now,
      pileOnEndsAt: now + PILE_ON_WINDOW_MS,
      activeBluff: null,
      lastStamp: {
        id: nextEventId('stamp'),
        type: 'lock_called',
        seatIndex,
        text: `${seat.name} LOCKED!`,
        createdAt: now,
      },
      log: appendLog(state.log, `${seat.name} smashed LOCK! PILE-ON THAP!`, 'alert', now),
    };

    if (state.mode === 'solo' && seatIndex === 0) {
      const quickSeats = lockedState.seats.map((s) =>
        s.seatIndex === 0 ? s : { ...s, slapTimeMs: 650 + s.seatIndex * 140 }
      ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];
      return {
        outcome: 'valid_lock',
        state: finalizeRoundFromSlaps({ ...lockedState, seats: quickSeats }, now),
      };
    }

    return { outcome: 'valid_lock', state: lockedState };
  }

  if (now < seat.lockStunUntil) {
    return { outcome: 'ignored', state };
  }

  const isBaited =
    state.activeBluff !== null &&
    state.activeBluff.bySeat !== seatIndex &&
    now <= state.activeBluff.expiresAt;

  const baitedBySeat = isBaited ? state.activeBluff!.bySeat : undefined;
  const baitedByName =
    baitedBySeat !== undefined ? state.seats[baitedBySeat].name : undefined;
  const victimBotPersona = seat.isBot ? seat.botPersona : undefined;

  const nextSeats = state.seats.map((s, idx) => {
    if (idx === seatIndex) {
      return {
        ...s,
        score: Math.max(0, s.score - FALSE_LOCK_PENALTY),
        roundScore: s.roundScore - FALSE_LOCK_PENALTY,
        falseLocksThisRound: s.falseLocksThisRound + 1,
        lockStunUntil: now + LOCK_STUN_MS,
      };
    }
    if (isBaited && idx === baitedBySeat) {
      const nextPersonas =
        victimBotPersona && !s.baitedBotPersonas.includes(victimBotPersona)
          ? [...s.baitedBotPersonas, victimBotPersona]
          : s.baitedBotPersonas;
      return {
        ...s,
        score: s.score + BLUFF_BAIT_BONUS,
        roundScore: s.roundScore + BLUFF_BAIT_BONUS,
        bluffsLanded: s.bluffsLanded + 1,
        baitedBotPersonas: nextPersonas,
      };
    }
    return s;
  }) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  const stampText = isBaited
    ? `BAITED! -${FALSE_LOCK_PENALTY}`
    : `FALSE LOCK! -${FALSE_LOCK_PENALTY}`;
  const logText = isBaited
    ? `${seat.name} got BAITED by ${baitedByName}! (-${FALSE_LOCK_PENALTY}, ${baitedByName} +${BLUFF_BAIT_BONUS})`
    : `${seat.name} hit FALSE LOCK! (-${FALSE_LOCK_PENALTY})`;

  return {
    outcome: isBaited ? 'baited' : 'false_lock',
    state: {
      ...state,
      seats: nextSeats,
      activeBluff:
        isBaited && state.activeBluff
          ? {
              ...state.activeBluff,
              baitedCount: state.activeBluff.baitedCount + 1,
            }
          : state.activeBluff,
      soloFalseLocks:
        state.mode === 'solo' && seatIndex === 0
          ? state.soloFalseLocks + 1
          : state.soloFalseLocks,
      lastStamp: {
        id: nextEventId('stamp'),
        type: isBaited ? 'baited' : 'false_lock',
        seatIndex,
        bySeatIndex: baitedBySeat,
        text: stampText,
        createdAt: now,
      },
      log: appendLog(state.log, logText, 'alert', now),
    },
  };
}

export function recordSlap(
  state: AuthoritativeMatchState,
  seatIndex: SeatIndex,
  reactionMs: number,
  now: number = Date.now()
): { accepted: boolean; allSlapped: boolean; state: AuthoritativeMatchState } {
  if (state.phase !== 'slap_open') {
    return { accepted: false, allSlapped: false, state };
  }
  const seat = state.seats[seatIndex];
  if (seat.slapTimeMs !== null) {
    return { accepted: false, allSlapped: false, state };
  }

  const cleanMs = Math.max(50, Math.round(reactionMs));
  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIndex ? { ...s, slapTimeMs: cleanMs } : s
  ) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

  const updated: AuthoritativeMatchState = {
    ...state,
    seats: nextSeats,
    log: appendLog(state.log, `${seat.name} slapped in +${cleanMs}ms!`, 'neutral', now),
  };

  const allSlapped = nextSeats.every((s) => s.slapTimeMs !== null);
  if (allSlapped) {
    return {
      accepted: true,
      allSlapped: true,
      state: finalizeRoundFromSlaps(updated, now),
    };
  }

  return { accepted: true, allSlapped: false, state: updated };
}

/**
 * Computes a concrete "So Close!" insight line on losses to fuel immediate rematches
 * (e.g., "Priya beat you by 110ms — you were 1 Mango away!").
 * Returns null if the viewer won the round.
 */
export function computeSoCloseInsight(view: ClientGameView): string | null {
  const summary = view.roundSummary;
  if (!summary || summary.winnerSeat === view.viewerSeat) return null;

  const mySeat = view.seats[view.viewerSeat];
  const myHand = mySeat?.hand ?? [];
  const counts = getItemCounts(myHand);

  let bestItemLabel = view.topic.items[0]?.label ?? 'chit';
  let bestCount = 0;
  for (const item of view.topic.items) {
    const c = counts.get(item.id) ?? 0;
    if (c > bestCount) {
      bestCount = c;
      bestItemLabel = item.label;
    }
  }
  const needed = Math.max(1, 4 - bestCount);

  const myRanking = summary.rankings.find((r) => r.seatIndex === view.viewerSeat);
  const reactionMs =
    myRanking && myRanking.reactionMs > 0 && myRanking.reactionMs <= PILE_ON_WINDOW_MS
      ? myRanking.reactionMs
      : null;

  if (reactionMs !== null) {
    return `${summary.winnerName} beat you by ${reactionMs}ms — you were ${needed} ${bestItemLabel} away!`;
  }
  return `${summary.winnerName} locked 4× ${summary.winningItemLabel} first — you were just ${needed} ${bestItemLabel} away!`;
}

/**
 * Computes a live Solo Speed-Run split comparing current cumulative pace against saved Personal Best
 * (e.g., green "-0.4s ahead of PB" or red "+0.2s behind").
 */
export function computeSoloPbSplit(
  view: ClientGameView,
  soloBests: SoloPersonalBests,
  liveElapsedTotalMs: number
): { deltaMs: number; label: string; ahead: boolean } | null {
  if (view.mode !== 'solo') return null;

  // Target per-round pace from bestTotalMs (5 rounds) or fastestRoundMs
  const targetPerRoundMs =
    soloBests.bestTotalMs !== null && soloBests.bestTotalMs > 0
      ? soloBests.bestTotalMs / Math.max(1, view.totalRounds)
      : soloBests.fastestRoundMs !== null && soloBests.fastestRoundMs > 0
        ? soloBests.fastestRoundMs
        : null;

  if (targetPerRoundMs === null) return null;

  const roundsElapsedFraction = Math.max(1, view.currentRound);
  const targetCumulativeMs = targetPerRoundMs * roundsElapsedFraction;
  const deltaMs = Math.round(liveElapsedTotalMs - targetCumulativeMs);
  const absSec = (Math.abs(deltaMs) / 1000).toFixed(1);
  const ahead = deltaMs <= 0;
  const label = ahead ? `-${absSec}s ahead of PB` : `+${absSec}s behind PB`;

  return { deltaMs, label, ahead };
}

/**
 * STRICT PRIVACY SANITIZER:
 * Never exposes another player's hidden chits to any client until round-end reveal
 * (during `slap_open`, exposes only the lock winner's 4 slammed matching chits on `lockedWinnerChits`).
 */
export function sanitizeStateForSeat(
  state: AuthoritativeMatchState,
  viewerSeat: SeatIndex,
  now: number = Date.now()
): ClientGameView {
  const isRoundRevealed = state.phase === 'round_end' || state.phase === 'match_end';

  let lockedWinnerChits: Chit[] | null = null;
  if (
    (state.phase === 'slap_open' || isRoundRevealed) &&
    state.lockWinnerSeat !== null
  ) {
    const winner = state.seats[state.lockWinnerSeat];
    const winningItemId = hasFourOfAKind(winner.hand) ?? winner.hand[0]?.itemId ?? '';
    lockedWinnerChits = winner.hand.filter((c) => c.itemId === winningItemId).slice(0, 4);
  }

  const publicSeats = state.seats.map((seat): PublicPlayerView => {
    const isViewer = seat.seatIndex === viewerSeat;
    const maxMatch = getMaxMatchCount(seat.hand);
    return {
      seatIndex: seat.seatIndex,
      id: seat.id,
      name: seat.name,
      avatarKey: seat.avatarKey,
      isBot: seat.isBot,
      botPersona: seat.botPersona,
      botTag: seat.botTag,
      isHost: seat.isHost,
      connected: seat.connected,
      score: seat.score,
      roundScore: seat.roundScore,
      handCount: seat.hand.length,
      hand: isViewer || isRoundRevealed ? seat.hand : null,
      lastReceivedItemId: isViewer ? seat.lastReceivedItemId : null,
      lastReceivedChitId: isViewer ? seat.lastReceivedChitId : null,
      lastReceivedAt: isViewer ? seat.lastReceivedAt : 0,
      queuedChitId: isViewer ? seat.queuedChitId : null,
      hasQueued: seat.queuedChitId !== null,
      hasThreeOfAKindTell: !isViewer && seat.isBot && maxMatch === 3 && state.phase === 'playing',
      fakeLockUsesLeft: seat.fakeLockUsesLeft,
      fakeLockCooldownUntil: seat.fakeLockCooldownUntil,
      lockStunUntil: seat.lockStunUntil,
      slapTimeMs: seat.slapTimeMs,
      roundsWon: seat.roundsWon,
      winStreak: seat.winStreak,
      bluffsLanded: seat.bluffsLanded,
      baitedBotPersonas: seat.baitedBotPersonas,
      fastestSlapMs: seat.fastestSlapMs,
    };
  }) as [PublicPlayerView, PublicPlayerView, PublicPlayerView, PublicPlayerView];

  return {
    mode: state.mode,
    roomCode: state.roomCode,
    viewerSeat,
    phase: state.phase,
    topic: state.topic,
    passingMode: state.passingMode,
    difficulty: state.difficulty,
    totalRounds: state.totalRounds,
    currentRound: state.currentRound,
    fillWithBots: state.fillWithBots,
    houseRules: state.houseRules,
    passDirection: state.passDirection,
    totalPassesInRound: state.totalPassesInRound,
    teacherFreezeUntil: state.teacherFreezeUntil,
    teacherFreezeTriggeredThisRound: state.teacherFreezeTriggeredThisRound,
    teacherPenaltiesThisRound: state.teacherPenaltiesThisRound,
    seats: publicSeats,
    activeTurnSeat: state.activeTurnSeat,
    passesInCurrentRotation: state.passesInCurrentRotation,
    rotationsWithoutProgress: state.rotationsWithoutProgress,
    rushBeatEndsAt: state.rushBeatEndsAt,
    serverNow: now,
    roundStartedAt: state.roundStartedAt,
    lockWinnerSeat: state.lockWinnerSeat,
    lockOpenedAt: state.lockOpenedAt,
    pileOnEndsAt: state.pileOnEndsAt,
    lockedWinnerChits,
    activeBluff: state.activeBluff,
    lastStamp: state.lastStamp,
    lastPassAnimation: state.lastPassAnimation,
    roundSummary: state.roundSummary,
    log: state.log,
    soloTotalMs: state.soloTotalMs,
    soloRoundTimesMs: state.soloRoundTimesMs,
    soloFalseLocks: state.soloFalseLocks,
    soloBestSlapMs: state.soloBestSlapMs,
  };
}
