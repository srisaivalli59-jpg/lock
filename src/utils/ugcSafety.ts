import { STARTER_TOPICS } from '../game/topics';
import type { Topic } from '../game/types';

export const MAX_NICKNAME_LENGTH = 14;
export const DEFAULT_SAFE_NICKNAME = 'Backbencher';

// Lightweight client/server profanity & slur blocklist (word-boundary & exact-token checked)
const BLOCKED_EXACT_WORDS = new Set<string>([
  'ass',
  'asshole',
  'bastard',
  'bitch',
  'bloody',
  'boob',
  'boobs',
  'bullshit',
  'chutiya',
  'chut',
  'cock',
  'crap',
  'cunt',
  'damn',
  'dick',
  'dumbass',
  'fag',
  'faggot',
  'fuck',
  'fucker',
  'fucking',
  'gaand',
  'gand',
  'gandu',
  'harami',
  'hell',
  'hoe',
  'idiot',
  'jerk',
  'kamina',
  'kamine',
  'kutta',
  'kutti',
  'lund',
  'madarchod',
  'mc',
  'bc',
  'bhenchod',
  'motherfucker',
  'nazi',
  'nigga',
  'nigger',
  'penis',
  'piss',
  'porn',
  'pussy',
  'randi',
  'rape',
  'rapist',
  'saala',
  'sala',
  'sex',
  'sexy',
  'shit',
  'shitty',
  'slut',
  'suck',
  'tits',
  'twat',
  'vagina',
  'whore',
  'wtf',
]);

// High-confidence root substrings that should also be caught when embedded (e.g. "fuck123", "f4ck")
const BLOCKED_SUBSTRINGS = [
  'fuck',
  'fack',
  'fuk',
  'fvck',
  'phuck',
  'shit',
  'bitch',
  'cunt',
  'nigger',
  'nigga',
  'faggot',
  'whore',
  'slut',
  'porn',
  'rape',
  'nazi',
  'chutiya',
  'bhenchod',
  'madarchod',
  'gandu',
  'asshole',
];

function normalizeLeet(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't');
}

export function containsProfanity(raw: string): boolean {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return false;

  const tokens = cleaned.split(' ');
  for (const token of tokens) {
    const lower = token.toLowerCase();
    const leet = normalizeLeet(token);
    if (BLOCKED_EXACT_WORDS.has(lower) || BLOCKED_EXACT_WORDS.has(leet)) {
      return true;
    }
    for (const root of BLOCKED_SUBSTRINGS) {
      if (lower.includes(root) || leet.includes(root)) {
        return true;
      }
    }
  }

  const squashed = normalizeLeet(cleaned.replace(/\s+/g, ''));
  for (const root of BLOCKED_SUBSTRINGS) {
    if (squashed.includes(root)) {
      return true;
    }
  }

  return false;
}

export interface SanitizedNicknameResult {
  nickname: string;
  wasFlagged: boolean;
  wasModified: boolean;
}

/**
 * Sanitizes any custom player display name for UGC safety:
 * - Alphanumeric + single spaces only
 * - Max 14 characters
 * - Falls back to "Backbencher" if empty or flagged by profanity filter
 */
export function sanitizePlayerNickname(raw: string): SanitizedNicknameResult {
  const original = typeof raw === 'string' ? raw : '';
  const stripped = original
    .replace(/[^a-zA-Z0-9 ]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const truncated = stripped.slice(0, MAX_NICKNAME_LENGTH).trim();

  if (!truncated) {
    return {
      nickname: DEFAULT_SAFE_NICKNAME,
      wasFlagged: false,
      wasModified: original.trim() !== DEFAULT_SAFE_NICKNAME,
    };
  }

  if (containsProfanity(truncated) || containsProfanity(original)) {
    return {
      nickname: DEFAULT_SAFE_NICKNAME,
      wasFlagged: true,
      wasModified: true,
    };
  }

  return {
    nickname: truncated,
    wasFlagged: false,
    wasModified: truncated !== original,
  };
}

/**
 * Returns true strictly for the 8 curated built-in starter topics (never user-created UGC).
 */
export function isCuratedStarterTopic(topic?: Topic | null): boolean {
  if (!topic || topic.isCustom) return false;
  return STARTER_TOPICS.some((starter) => starter.id === topic.id);
}

/**
 * Resolves any topic to one of the 8 curated built-in packs for Online Rooms
 * so player-typed custom text is never transmitted or broadcast to other players.
 */
export function resolveOnlineSafeTopic(topic?: Topic | null): Topic {
  if (topic && !topic.isCustom) {
    const match = STARTER_TOPICS.find((starter) => starter.id === topic.id);
    if (match) return match;
  }
  return STARTER_TOPICS[0];
}
