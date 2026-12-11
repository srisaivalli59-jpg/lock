export type DeskTheme =
  | 'classic'
  | 'chalkboard'
  | 'midnight'
  | 'graph'
  | 'exam'
  | 'doodle';

export interface DeskThemeOption {
  id: DeskTheme;
  label: string;
  shortLabel: string;
  swatchBg: string;
  swatchAccent: string;
  requiredLevel: number;
  unlockHint?: string;
}

export const DESK_THEME_OPTIONS: DeskThemeOption[] = [
  {
    id: 'classic',
    label: 'Classic Desk',
    shortLabel: 'Classic',
    swatchBg: '#8A5229',
    swatchAccent: '#FDFCF7',
    requiredLevel: 1,
  },
  {
    id: 'chalkboard',
    label: 'Chalkboard',
    shortLabel: 'Chalk',
    swatchBg: '#1D3B2A',
    swatchAccent: '#A7F3D0',
    requiredLevel: 1,
  },
  {
    id: 'midnight',
    label: 'Midnight Study',
    shortLabel: 'Midnight',
    swatchBg: '#161B2E',
    swatchAccent: '#FDE68A',
    requiredLevel: 1,
  },
  {
    id: 'graph',
    label: 'Graph Paper',
    shortLabel: 'Graph',
    swatchBg: '#0F4C81',
    swatchAccent: '#E0F2FE',
    requiredLevel: 3,
    unlockHint: 'Unlocks at Lv. 3',
  },
  {
    id: 'exam',
    label: 'Exam Answer Sheet',
    shortLabel: 'Exam',
    swatchBg: '#7C2D12',
    swatchAccent: '#FEF3C7',
    requiredLevel: 6,
    unlockHint: 'Unlocks at Lv. 6',
  },
  {
    id: 'doodle',
    label: 'Backbench Doodle',
    shortLabel: 'Doodle',
    swatchBg: '#4C1D95',
    swatchAccent: '#F3E8FF',
    requiredLevel: 10,
    unlockHint: 'Unlocks at Lv. 10',
  },
];

export function isDeskThemeUnlocked(theme: DeskTheme, playerLevel: number): boolean {
  const opt = DESK_THEME_OPTIONS.find((o) => o.id === theme);
  if (!opt) return true;
  return Math.max(1, playerLevel) >= opt.requiredLevel;
}

const THEME_STORAGE_KEY = 'lock_desk_theme_v1';
const REDUCED_MOTION_STORAGE_KEY = 'lock_reduced_motion_v1';
const LEFT_HAND_MODE_STORAGE_KEY = 'lock_left_hand_mode_v1';
const PLAYER_PROFILE_STORAGE_KEY = 'lock_player_profile_v1';
const HOUSE_RULES_STORAGE_KEY = 'lock_house_rules_v1';
const TUTORIAL_DONE_STORAGE_KEY = 'lock_tutorial_done_v1';

const VALID_DESK_THEMES: readonly DeskTheme[] = [
  'classic',
  'chalkboard',
  'midnight',
  'graph',
  'exam',
  'doodle',
];

export function loadDeskTheme(): DeskTheme {
  if (typeof window === 'undefined') return 'classic';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY) as DeskTheme | null;
    if (raw && VALID_DESK_THEMES.includes(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'classic';
}

export function saveDeskTheme(theme: DeskTheme): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(REDUCED_MOTION_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function saveReducedMotion(reduced: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REDUCED_MOTION_STORAGE_KEY, reduced ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function loadLeftHandMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LEFT_HAND_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveLeftHandMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEFT_HAND_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export type PlayerAvatarId = 'you' | 'golu' | 'priya' | 'amit' | 'guest1' | 'guest2';

export type BenchTitle =
  | 'Backbencher'
  | 'Topper'
  | 'Monitor'
  | 'Bluff King'
  | 'Chit Master'
  | 'Speed Demon';

export interface PlayerAvatarOption {
  id: PlayerAvatarId;
  label: string;
  vibe: string;
}

export const PLAYER_AVATAR_OPTIONS: PlayerAvatarOption[] = [
  { id: 'you', label: 'Aarav', vibe: 'Bench Leader' },
  { id: 'golu', label: 'Golu', vibe: 'Speed Slapper' },
  { id: 'priya', label: 'Priya', vibe: 'Master Bluffer' },
  { id: 'amit', label: 'Amit', vibe: 'Calm Strategist' },
  { id: 'guest1', label: 'Riya', vibe: 'Sketch Artist' },
  { id: 'guest2', label: 'Kabir', vibe: 'Backbench Pro' },
];

export const BENCH_TITLE_OPTIONS: BenchTitle[] = [
  'Backbencher',
  'Topper',
  'Monitor',
  'Bluff King',
  'Chit Master',
  'Speed Demon',
];

export interface PlayerProfile {
  avatarId: PlayerAvatarId;
  benchTitle: BenchTitle;
}

export const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  avatarId: 'you',
  benchTitle: 'Backbencher',
};

export function loadPlayerProfile(): PlayerProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PLAYER_PROFILE };
  try {
    const raw = window.localStorage.getItem(PLAYER_PROFILE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYER_PROFILE };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const validAvatar = PLAYER_AVATAR_OPTIONS.some((a) => a.id === parsed.avatarId)
      ? (parsed.avatarId as PlayerAvatarId)
      : DEFAULT_PLAYER_PROFILE.avatarId;
    const validTitle = BENCH_TITLE_OPTIONS.includes(parsed.benchTitle as BenchTitle)
      ? (parsed.benchTitle as BenchTitle)
      : DEFAULT_PLAYER_PROFILE.benchTitle;
    return {
      avatarId: validAvatar,
      benchTitle: validTitle,
    };
  } catch {
    return { ...DEFAULT_PLAYER_PROFILE };
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export interface HouseRulesConfig {
  teachersComing: boolean;
  reverseBench: boolean;
}

export const DEFAULT_HOUSE_RULES: HouseRulesConfig = {
  teachersComing: false,
  reverseBench: false,
};

export function loadHouseRules(): HouseRulesConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_HOUSE_RULES };
  try {
    const raw = window.localStorage.getItem(HOUSE_RULES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HOUSE_RULES };
    const parsed = JSON.parse(raw) as Partial<HouseRulesConfig>;
    return {
      teachersComing: Boolean(parsed.teachersComing),
      reverseBench: Boolean(parsed.reverseBench),
    };
  } catch {
    return { ...DEFAULT_HOUSE_RULES };
  }
}

export function saveHouseRules(rules: HouseRulesConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HOUSE_RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage errors
  }
}

export function isTutorialDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTORIAL_DONE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialDone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TUTORIAL_DONE_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}
