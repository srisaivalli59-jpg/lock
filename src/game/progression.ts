import type { PassingMode } from './types';

export type StampId =
  | 'first_thap'
  | 'bluff_master'
  | 'three_win_streak'
  | 'speed_demon'
  | 'topic_explorer'
  | 'clean_sweep'
  | 'bluffed_amit'
  | 'bluffed_priya'
  | 'bluffed_golu'
  | 'sub_300_reflex'
  | 'five_win_streak'
  | 'house_rules_chaos'
  | 'all_topics_played'
  | 'rush_champion'
  | 'teacher_survived'
  | 'notebook_legend';

export interface StampDefinition {
  id: StampId;
  title: string;
  subtitle: string;
  ink: 'crimson' | 'gold';
}

export const STAMP_CATALOG: StampDefinition[] = [
  {
    id: 'first_thap',
    title: 'First THAP!',
    subtitle: 'Win your very first round of LOCK!',
    ink: 'crimson',
  },
  {
    id: 'bluff_master',
    title: 'Bluff Master',
    subtitle: 'Bait an opponent into a false slap with FAKE LOCK!',
    ink: 'gold',
  },
  {
    id: 'three_win_streak',
    title: '3-Win Streak',
    subtitle: 'Win 3 rounds in a row without losing a hand.',
    ink: 'crimson',
  },
  {
    id: 'speed_demon',
    title: 'Speed Demon',
    subtitle: 'Slap THAP! in under 1,200 ms.',
    ink: 'gold',
  },
  {
    id: 'topic_explorer',
    title: 'Topic Explorer',
    subtitle: 'Play rounds across 3 different Topic Packs.',
    ink: 'crimson',
  },
  {
    id: 'clean_sweep',
    title: 'Clean Sweep',
    subtitle: 'Win a match with zero false-lock penalties.',
    ink: 'gold',
  },
  {
    id: 'bluffed_amit',
    title: 'Bluffed Amit',
    subtitle: 'Trick calm strategist Amit with a FAKE LOCK!',
    ink: 'gold',
  },
  {
    id: 'bluffed_priya',
    title: 'Bluffed Priya',
    subtitle: 'Out-bluff master bluffer Priya at her own game.',
    ink: 'crimson',
  },
  {
    id: 'bluffed_golu',
    title: 'Bluffed Golu',
    subtitle: 'Catch speedy Golu slapping on your FAKE LOCK!',
    ink: 'gold',
  },
  {
    id: 'sub_300_reflex',
    title: 'Sub-300ms Reflex',
    subtitle: 'Land a lightning THAP! reaction in 300 ms or under.',
    ink: 'gold',
  },
  {
    id: 'five_win_streak',
    title: '5-Win Streak',
    subtitle: 'Chain 5 consecutive round victories in a row.',
    ink: 'crimson',
  },
  {
    id: 'house_rules_chaos',
    title: 'House Rules Chaos',
    subtitle: 'Win a round with Classroom House Rules enabled.',
    ink: 'crimson',
  },
  {
    id: 'all_topics_played',
    title: 'All Topics Played',
    subtitle: 'Play rounds across 8 different Topic Hub packs.',
    ink: 'gold',
  },
  {
    id: 'rush_champion',
    title: 'Rush Champion',
    subtitle: 'Win a full match in Simultaneous Rush mode.',
    ink: 'crimson',
  },
  {
    id: 'teacher_survived',
    title: 'Teacher Survived',
    subtitle: "Win a Teacher's Coming! round with zero freeze penalties.",
    ink: 'gold',
  },
  {
    id: 'notebook_legend',
    title: 'Notebook Legend',
    subtitle: 'Complete 5 full notebook matches.',
    ink: 'gold',
  },
];

export interface DailyChallengeTemplate {
  id: string;
  title: string;
  description: string;
  xpReward: number;
}

export const DAILY_CHALLENGE_POOL: DailyChallengeTemplate[] = [
  {
    id: 'win_with_fake_lock',
    title: 'Win a Round Using FAKE LOCK!',
    description: 'Trigger a FAKE LOCK! and win the round.',
    xpReward: 120,
  },
  {
    id: 'slap_under_950ms',
    title: 'Lightning Slap (< 950ms)',
    description: 'Slap the table in under 950ms during a LOCK! event.',
    xpReward: 120,
  },
  {
    id: 'fast_round_win',
    title: 'Quick Notebook Win (< 20s)',
    description: 'Win a round in under 20 seconds.',
    xpReward: 120,
  },
  {
    id: 'bait_a_classmate',
    title: 'Classmate Baiter',
    description: 'Bait at least 1 opponent with FAKE LOCK! in any round.',
    xpReward: 120,
  },
  {
    id: 'rush_mode_victor',
    title: 'Simultaneous Rush Victor',
    description: 'Win a round in Fast Simultaneous Rush mode.',
    xpReward: 120,
  },
];

export interface PlayerProgression {
  xp: number;
  winStreak: number;
  bestWinStreak: number;
  totalRoundsWon: number;
  totalRoundsPlayed: number;
  totalBluffsLanded: number;
  totalMatchesCompleted: number;
  fastestReactionMs: number | null;
  topicsPlayed: string[];
  unlockedStamps: Record<string, number>;
  completedDailyDates: Record<string, number>;
}

const PROGRESSION_STORAGE_KEY = 'lock_player_progression_v1';

const RANK_TITLES = [
  'Backbencher',
  'Desk Ace',
  'Chit Shark',
  'Monitor',
  'Class Topper',
  'Head Prefect',
  'Principal Legend',
];

export function createDefaultProgression(): PlayerProgression {
  return {
    xp: 0,
    winStreak: 0,
    bestWinStreak: 0,
    totalRoundsWon: 0,
    totalRoundsPlayed: 0,
    totalBluffsLanded: 0,
    totalMatchesCompleted: 0,
    fastestReactionMs: null,
    topicsPlayed: [],
    unlockedStamps: {},
    completedDailyDates: {},
  };
}

export const createInitialProgression = createDefaultProgression;

export function loadProgression(): PlayerProgression {
  if (typeof window === 'undefined') return createDefaultProgression();
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return createDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;
    return {
      xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? parsed.xp : 0,
      winStreak: typeof parsed.winStreak === 'number' && parsed.winStreak >= 0 ? parsed.winStreak : 0,
      bestWinStreak:
        typeof parsed.bestWinStreak === 'number' && parsed.bestWinStreak >= 0
          ? parsed.bestWinStreak
          : 0,
      totalRoundsWon:
        typeof parsed.totalRoundsWon === 'number' && parsed.totalRoundsWon >= 0
          ? parsed.totalRoundsWon
          : 0,
      totalRoundsPlayed:
        typeof parsed.totalRoundsPlayed === 'number' && parsed.totalRoundsPlayed >= 0
          ? parsed.totalRoundsPlayed
          : 0,
      totalBluffsLanded:
        typeof parsed.totalBluffsLanded === 'number' && parsed.totalBluffsLanded >= 0
          ? parsed.totalBluffsLanded
          : 0,
      totalMatchesCompleted:
        typeof parsed.totalMatchesCompleted === 'number' && parsed.totalMatchesCompleted >= 0
          ? parsed.totalMatchesCompleted
          : 0,
      fastestReactionMs:
        typeof parsed.fastestReactionMs === 'number' && parsed.fastestReactionMs > 0
          ? parsed.fastestReactionMs
          : null,
      topicsPlayed: Array.isArray(parsed.topicsPlayed)
        ? parsed.topicsPlayed.filter((t): t is string => typeof t === 'string')
        : [],
      unlockedStamps:
        parsed.unlockedStamps && typeof parsed.unlockedStamps === 'object'
          ? parsed.unlockedStamps
          : {},
      completedDailyDates:
        parsed.completedDailyDates && typeof parsed.completedDailyDates === 'object'
          ? parsed.completedDailyDates
          : {},
    };
  } catch {
    return createDefaultProgression();
  }
}

export function saveProgression(prog: PlayerProgression): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage quota errors
  }
}

export interface LevelInfo {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safeXp;
  let needed = 150;

  while (remaining >= needed && level < 50) {
    remaining -= needed;
    level += 1;
    needed = 150 + (level - 1) * 50;
  }

  const rankIndex = Math.min(RANK_TITLES.length - 1, level - 1);
  const rankTitle = RANK_TITLES[rankIndex];
  const progressPct = Math.min(100, Math.max(0, Math.round((remaining / needed) * 100)));

  return {
    level,
    rankTitle,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPct,
  };
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const getLocalDateKey = getTodayDateKey;

export function getDailyChallengeForDate(dateKey = getTodayDateKey()): DailyChallengeTemplate {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const index = hash % DAILY_CHALLENGE_POOL.length;
  return DAILY_CHALLENGE_POOL[index];
}

export function isDailyChallengeCompleted(
  prog: PlayerProgression,
  dateKey = getTodayDateKey()
): boolean {
  return Boolean(prog.completedDailyDates[dateKey]);
}

export interface RoundProgressEvent {
  wonRound: boolean;
  usedFakeLockThisRound: boolean;
  bluffsLandedThisRound: number;
  baitedBotPersonas?: string[];
  reactionMs: number | null;
  roundDurationMs: number;
  topicId: string;
  passingMode: PassingMode;
  isMatchEnd: boolean;
  wonMatch: boolean;
  falseLocksInMatch: number;
  houseRulesActive?: boolean;
  teachersComingActive?: boolean;
  teacherPenaltiesInRound?: number;
  dateKey?: string;
  now?: number;
}

export interface RoundProgressEvaluationResult {
  progression: PlayerProgression;
  xpGained: number;
  newlyUnlockedStamps: StampId[];
  dailyChallengeJustCompleted: boolean;
}

export function evaluateRoundProgression(
  prev: PlayerProgression,
  event: RoundProgressEvent
): RoundProgressEvaluationResult {
  const timestamp = event.now ?? Date.now();
  const dateKey = event.dateKey ?? getTodayDateKey(new Date(timestamp));

  const next: PlayerProgression = {
    ...prev,
    topicsPlayed: [...prev.topicsPlayed],
    unlockedStamps: { ...prev.unlockedStamps },
    completedDailyDates: { ...prev.completedDailyDates },
  };

  next.totalRoundsPlayed += 1;
  if (!next.topicsPlayed.includes(event.topicId)) {
    next.topicsPlayed.push(event.topicId);
  }

  let xpGained = 25; // Base participation XP
  if (event.wonRound) {
    next.totalRoundsWon += 1;
    next.winStreak += 1;
    next.bestWinStreak = Math.max(next.bestWinStreak, next.winStreak);
    xpGained += 55 + Math.min(40, (next.winStreak - 1) * 10);
  } else {
    next.winStreak = 0;
  }

  if (event.bluffsLandedThisRound > 0) {
    next.totalBluffsLanded += event.bluffsLandedThisRound;
    xpGained += event.bluffsLandedThisRound * 35;
  }

  if (event.reactionMs !== null && event.reactionMs > 0) {
    if (next.fastestReactionMs === null || event.reactionMs < next.fastestReactionMs) {
      next.fastestReactionMs = event.reactionMs;
    }
    if (event.reactionMs < 950) {
      xpGained += 20;
    }
  }

  if (event.isMatchEnd) {
    next.totalMatchesCompleted += 1;
    xpGained += event.wonMatch ? 75 : 30;
  }

  const newlyUnlockedStamps: StampId[] = [];
  const tryUnlock = (id: StampId, condition: boolean) => {
    if (condition && !next.unlockedStamps[id]) {
      next.unlockedStamps[id] = timestamp;
      newlyUnlockedStamps.push(id);
      xpGained += 45;
    }
  };

  const baitedPersonas = event.baitedBotPersonas ?? [];

  tryUnlock('first_thap', next.totalRoundsWon >= 1);
  tryUnlock('bluff_master', next.totalBluffsLanded >= 1);
  tryUnlock('three_win_streak', next.winStreak >= 3 || next.bestWinStreak >= 3);
  tryUnlock(
    'speed_demon',
    event.reactionMs !== null && event.reactionMs > 0 && event.reactionMs < 1200
  );
  tryUnlock('topic_explorer', next.topicsPlayed.length >= 3);
  tryUnlock(
    'clean_sweep',
    event.isMatchEnd && event.wonMatch && event.falseLocksInMatch === 0
  );
  tryUnlock(
    'bluffed_amit',
    baitedPersonas.includes('amit') || baitedPersonas.includes('cautious')
  );
  tryUnlock(
    'bluffed_priya',
    baitedPersonas.includes('priya') || baitedPersonas.includes('bluffer')
  );
  tryUnlock(
    'bluffed_golu',
    baitedPersonas.includes('golu') || baitedPersonas.includes('speedy')
  );
  tryUnlock(
    'sub_300_reflex',
    event.reactionMs !== null && event.reactionMs > 0 && event.reactionMs <= 300
  );
  tryUnlock('five_win_streak', next.winStreak >= 5 || next.bestWinStreak >= 5);
  tryUnlock('house_rules_chaos', Boolean(event.houseRulesActive) && event.wonRound);
  tryUnlock('all_topics_played', next.topicsPlayed.length >= 8);
  tryUnlock(
    'rush_champion',
    event.isMatchEnd && event.wonMatch && event.passingMode === 'rush'
  );
  tryUnlock(
    'teacher_survived',
    Boolean(event.teachersComingActive) &&
      event.wonRound &&
      (event.teacherPenaltiesInRound ?? 0) === 0
  );
  tryUnlock('notebook_legend', next.totalMatchesCompleted >= 5);

  // Daily Challenge Evaluation
  const challenge = getDailyChallengeForDate(dateKey);
  let dailyChallengeJustCompleted = false;
  if (!next.completedDailyDates[dateKey]) {
    let met = false;
    switch (challenge.id) {
      case 'win_with_fake_lock':
        met = event.wonRound && event.usedFakeLockThisRound;
        break;
      case 'slap_under_950ms':
        met = event.reactionMs !== null && event.reactionMs > 0 && event.reactionMs < 950;
        break;
      case 'fast_round_win':
        met = event.wonRound && event.roundDurationMs > 0 && event.roundDurationMs < 20000;
        break;
      case 'bait_a_classmate':
        met = event.bluffsLandedThisRound >= 1;
        break;
      case 'rush_mode_victor':
        met = event.wonRound && event.passingMode === 'rush';
        break;
    }
    if (met) {
      next.completedDailyDates[dateKey] = timestamp;
      dailyChallengeJustCompleted = true;
      xpGained += challenge.xpReward;
    }
  }

  next.xp += xpGained;

  return {
    progression: next,
    xpGained,
    newlyUnlockedStamps,
    dailyChallengeJustCompleted,
  };
}

export function getUnlockedStampCount(prog: PlayerProgression): number {
  return STAMP_CATALOG.filter((s) => Boolean(prog.unlockedStamps[s.id])).length;
}
