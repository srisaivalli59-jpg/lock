export type SeatIndex = 0 | 1 | 2 | 3;

export type GameMode = 'bots' | 'online' | 'solo';

export type PassingMode = 'classic' | 'rush';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type RoundPhase = 'lobby' | 'playing' | 'slap_open' | 'round_end' | 'match_end';

export interface TopicItem {
  id: string;
  label: string;
  iconKey: string;
  accentColor: string;
}

export interface Topic {
  id: string;
  title: string;
  isCustom?: boolean;
  items: [TopicItem, TopicItem, TopicItem, TopicItem];
}

export interface Chit {
  id: string;
  itemId: string;
  label: string;
  iconKey: string;
  accentColor: string;
}

export type BotPersona = 'speedy' | 'bluffer' | 'calm';

export interface HouseRulesState {
  teachersComing: boolean;
  reverseBench: boolean;
}

export interface PlayerSeatState {
  seatIndex: SeatIndex;
  id: string;
  name: string;
  avatarKey: 'you' | 'golu' | 'rahul' | 'priya' | 'amit' | 'guest1' | 'guest2' | 'guest3';
  isBot: boolean;
  botPersona?: BotPersona;
  botTag?: string;
  isHost?: boolean;
  connected: boolean;
  score: number;
  roundScore: number;
  hand: Chit[];
  lastReceivedItemId: string | null;
  lastReceivedChitId: string | null;
  lastReceivedAt: number;
  lastPassedSlotIndex: number | null;
  recentPassedItemIds: string[];
  queuedChitId: string | null;
  fakeLockUsesLeft: number;
  fakeLockCooldownUntil: number;
  lockStunUntil: number;
  falseLocksThisRound: number;
  slapTimeMs: number | null;
  roundsWon: number;
  winStreak: number;
  bluffsLanded: number;
  baitedBotPersonas: BotPersona[];
  fastestSlapMs: number | null;
}

export interface PublicPlayerView {
  seatIndex: SeatIndex;
  id: string;
  name: string;
  avatarKey: PlayerSeatState['avatarKey'];
  isBot: boolean;
  botPersona?: BotPersona;
  botTag?: string;
  isHost?: boolean;
  connected: boolean;
  score: number;
  roundScore: number;
  handCount: number;
  /** Only populated for the viewer's own seat during active play! */
  hand: Chit[] | null;
  lastReceivedItemId: string | null;
  lastReceivedChitId: string | null;
  lastReceivedAt: number;
  queuedChitId: string | null;
  hasQueued: boolean;
  /** Subtle classmate sweat-drop tell when an opponent bot holds 3 matching chits */
  hasThreeOfAKindTell: boolean;
  fakeLockUsesLeft: number;
  fakeLockCooldownUntil: number;
  lockStunUntil: number;
  slapTimeMs: number | null;
  roundsWon: number;
  winStreak: number;
  bluffsLanded: number;
  baitedBotPersonas: BotPersona[];
  fastestSlapMs: number | null;
}

export interface StampEvent {
  id: string;
  type:
    | 'false_lock'
    | 'baited'
    | 'bluff_failed'
    | 'table_shake'
    | 'bluff_lunge'
    | 'lock_called'
    | 'teacher_freeze'
    | 'teacher_caught'
    | 'reverse_bench';
  seatIndex: SeatIndex | null;
  bySeatIndex?: SeatIndex;
  text: string;
  createdAt: number;
}

export interface PassAnimationEvent {
  id: string;
  passes: Array<{
    fromSeat: SeatIndex;
    toSeat: SeatIndex;
  }>;
  createdAt: number;
}

export interface RoundRankingEntry {
  rank: 1 | 2 | 3 | 4;
  seatIndex: SeatIndex;
  name: string;
  isBot: boolean;
  reactionMs: number;
  roundPoints: number;
  totalScore: number;
  missed: boolean;
  statusLabel: 'LOCK!' | 'Safe' | 'MISSED!';
}

export interface RoundSummary {
  roundNumber: number;
  winnerSeat: SeatIndex;
  winnerName: string;
  winningItemId: string;
  winningItemLabel: string;
  winnerChits: Chit[];
  rankings: RoundRankingEntry[];
  roundDurationMs: number;
}

export interface ActiveBluff {
  bySeat: SeatIndex;
  triggeredAt: number;
  expiresAt: number;
  baitedCount: number;
}

export interface GameLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'alert' | 'blue' | 'win';
  createdAt: number;
}

export interface AuthoritativeMatchState {
  mode: GameMode;
  roomCode: string | null;
  phase: RoundPhase;
  topic: Topic;
  passingMode: PassingMode;
  difficulty: Difficulty;
  totalRounds: number;
  currentRound: number;
  fillWithBots: boolean;
  houseRules: HouseRulesState;
  passDirection: 1 | -1;
  totalPassesInRound: number;
  teacherFreezeUntil: number;
  teacherFreezeTriggeredThisRound: boolean;
  teacherPenaltiesThisRound: number;
  seats: [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];
  /** Classic mode: which seat currently must pass a chit */
  activeTurnSeat: SeatIndex;
  /** Number of passes completed in current classic rotation (0..3) */
  passesInCurrentRotation: number;
  /** Full rotations/beats completed since anyone's max matching count increased */
  rotationsWithoutProgress: number;
  /** Highest count of identical chits held by any player at last progress check */
  highestMatchCountSeen: number;
  /** In-transit chits (kept empty after atomic commit, asserted in invariant) */
  inTransit: Chit[];
  /** Rush mode: timestamp when current 2.0s beat ends */
  rushBeatEndsAt: number;
  roundStartedAt: number;
  lockWinnerSeat: SeatIndex | null;
  lockOpenedAt: number | null;
  pileOnEndsAt: number | null;
  activeBluff: ActiveBluff | null;
  lastStamp: StampEvent | null;
  lastPassAnimation: PassAnimationEvent | null;
  roundSummary: RoundSummary | null;
  log: GameLogEntry[];
  /** Solo mode metrics */
  soloTotalMs: number;
  soloRoundTimesMs: number[];
  soloFalseLocks: number;
  soloBestSlapMs: number | null;
}

export interface ClientGameView {
  mode: GameMode;
  roomCode: string | null;
  viewerSeat: SeatIndex;
  phase: RoundPhase;
  topic: Topic;
  passingMode: PassingMode;
  difficulty: Difficulty;
  totalRounds: number;
  currentRound: number;
  fillWithBots: boolean;
  houseRules: HouseRulesState;
  passDirection: 1 | -1;
  totalPassesInRound: number;
  teacherFreezeUntil: number;
  teacherFreezeTriggeredThisRound: boolean;
  teacherPenaltiesThisRound: number;
  seats: [PublicPlayerView, PublicPlayerView, PublicPlayerView, PublicPlayerView];
  activeTurnSeat: SeatIndex;
  passesInCurrentRotation: number;
  rotationsWithoutProgress: number;
  rushBeatEndsAt: number;
  serverNow: number;
  roundStartedAt: number;
  lockWinnerSeat: SeatIndex | null;
  lockOpenedAt: number | null;
  pileOnEndsAt: number | null;
  lockedWinnerChits: Chit[] | null;
  activeBluff: ActiveBluff | null;
  lastStamp: StampEvent | null;
  lastPassAnimation: PassAnimationEvent | null;
  roundSummary: RoundSummary | null;
  log: GameLogEntry[];
  soloTotalMs: number;
  soloRoundTimesMs: number[];
  soloFalseLocks: number;
  soloBestSlapMs: number | null;
}

export interface SoloPersonalBests {
  bestTotalMs: number | null;
  fastestRoundMs: number | null;
  bestReactionMs: number | null;
  cleanRunsCompleted: number;
}

export interface RoomSettingsUpdate {
  topic?: Topic;
  passingMode?: PassingMode;
  totalRounds?: 3 | 5;
  fillWithBots?: boolean;
  difficulty?: Difficulty;
  houseRules?: HouseRulesState;
}

export type WsClientMessage =
  | { type: 'create_room'; playerName: string; settings?: RoomSettingsUpdate }
  | { type: 'join_room'; roomCode: string; playerName: string }
  | { type: 'leave_room' }
  | { type: 'kick_player'; seatIndex: SeatIndex }
  | { type: 'update_settings'; settings: RoomSettingsUpdate }
  | { type: 'start_match' }
  | { type: 'pass_chit'; chitId: string }
  | { type: 'queue_chit'; chitId: string }
  | { type: 'press_lock' }
  | { type: 'press_slap'; reactionMs: number }
  | { type: 'press_fake_lock' }
  | { type: 'next_round' }
  | { type: 'rematch' }
  | { type: 'ping'; sentAt: number };

export type WsServerMessage =
  | { type: 'room_joined'; roomCode: string; seatIndex: SeatIndex; state: ClientGameView }
  | { type: 'state_update'; state: ClientGameView }
  | { type: 'lock_open'; winnerSeat: SeatIndex; winnerName: string; serverOpenedAt: number }
  | { type: 'action_rejected'; reason: string }
  | { type: 'error'; message: string }
  | { type: 'pong'; sentAt: number; serverTime: number };
