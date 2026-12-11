import type { Topic, TopicItem } from './types';

export const STARTER_TOPICS: Topic[] = [
  {
    id: 'fruits',
    title: 'Fruits',
    items: [
      { id: 'mango', label: 'Mango', iconKey: 'mango', accentColor: '#D97706' },
      { id: 'apple', label: 'Apple', iconKey: 'apple', accentColor: '#DC2626' },
      { id: 'banana', label: 'Banana', iconKey: 'banana', accentColor: '#CA8A04' },
      { id: 'orange', label: 'Orange', iconKey: 'orange', accentColor: '#EA580C' },
    ],
  },
  {
    id: 'street-food',
    title: 'Indian Street Food',
    items: [
      { id: 'pani-puri', label: 'Pani Puri', iconKey: 'pani-puri', accentColor: '#059669' },
      { id: 'samosa', label: 'Samosa', iconKey: 'samosa', accentColor: '#B45309' },
      { id: 'vada-pav', label: 'Vada Pav', iconKey: 'vada-pav', accentColor: '#DC2626' },
      { id: 'jalebi', label: 'Jalebi', iconKey: 'jalebi', accentColor: '#EA580C' },
    ],
  },
  {
    id: 'animals',
    title: 'Animals',
    items: [
      { id: 'tiger', label: 'Tiger', iconKey: 'tiger', accentColor: '#EA580C' },
      { id: 'peacock', label: 'Peacock', iconKey: 'peacock', accentColor: '#0284C7' },
      { id: 'elephant', label: 'Elephant', iconKey: 'elephant', accentColor: '#475569' },
      { id: 'monkey', label: 'Monkey', iconKey: 'monkey', accentColor: '#92400E' },
    ],
  },
  {
    id: 'colors',
    title: 'Colors',
    items: [
      { id: 'red', label: 'Red', iconKey: 'color-red', accentColor: '#DC2626' },
      { id: 'blue', label: 'Blue', iconKey: 'color-blue', accentColor: '#2563EB' },
      { id: 'yellow', label: 'Yellow', iconKey: 'color-yellow', accentColor: '#CA8A04' },
      { id: 'green', label: 'Green', iconKey: 'color-green', accentColor: '#16A34A' },
    ],
  },
  {
    id: 'sports',
    title: 'Sports',
    items: [
      { id: 'cricket', label: 'Cricket', iconKey: 'cricket', accentColor: '#B91C1C' },
      { id: 'kabaddi', label: 'Kabaddi', iconKey: 'kabaddi', accentColor: '#C2410C' },
      { id: 'football', label: 'Football', iconKey: 'football', accentColor: '#1E293B' },
      { id: 'badminton', label: 'Badminton', iconKey: 'badminton', accentColor: '#0284C7' },
    ],
  },
  {
    id: 'retro-school',
    title: 'Retro School',
    items: [
      { id: 'chalk', label: 'Chalk', iconKey: 'chalk', accentColor: '#475569' },
      { id: 'tiffin', label: 'Tiffin', iconKey: 'tiffin', accentColor: '#D97706' },
      { id: 'slam-book', label: 'Slam Book', iconKey: 'slam-book', accentColor: '#DB2777' },
      { id: 'compass', label: 'Compass', iconKey: 'compass', accentColor: '#2563EB' },
    ],
  },
  {
    id: 'bollywood',
    title: 'Bollywood Classics',
    items: [
      { id: 'film-reel', label: 'Film Reel', iconKey: 'film-reel', accentColor: '#B91C1C' },
      { id: 'clapperboard', label: 'Clapperboard', iconKey: 'clapperboard', accentColor: '#D97706' },
      { id: 'popcorn', label: 'Popcorn', iconKey: 'popcorn', accentColor: '#059669' },
      { id: 'spotlight', label: 'Spotlight', iconKey: 'spotlight', accentColor: '#2563EB' },
    ],
  },
  {
    id: 'tech-code',
    title: 'Tech & Code',
    items: [
      { id: 'laptop', label: 'Laptop', iconKey: 'laptop', accentColor: '#2563EB' },
      { id: 'code', label: 'Code', iconKey: 'code', accentColor: '#059669' },
      { id: 'robot', label: 'Robot', iconKey: 'robot', accentColor: '#DC2626' },
      { id: 'rocket', label: 'Rocket', iconKey: 'rocket', accentColor: '#D97706' },
    ],
  },
];

const CUSTOM_ACCENTS = ['#2563EB', '#DC2626', '#059669', '#D97706'] as const;
const CUSTOM_TOPICS_STORAGE_KEY = 'lock_custom_topics_v1';

export const MAX_CUSTOM_ITEM_LENGTH = 16;
export const MAX_CUSTOM_TITLE_LENGTH = 24;

/**
 * Extracts 1-2 crisp uppercase initials for custom topic watercolor splash badges
 * (e.g. "Chai" -> "CH", "Bun Maska" -> "BM", "Filter Coffee" -> "FC", "" -> "★").
 */
export function getCustomItemInitials(label?: string): string {
  const cleaned = (label ?? '').trim();
  if (!cleaned) return '★';
  const tokens = cleaned
    .split(/[\s\-_/]+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);
  if (tokens.length === 0) return '★';
  if (tokens.length >= 2) {
    return `${tokens[0][0]}${tokens[1][0]}`.toUpperCase();
  }
  return tokens[0].slice(0, 2).toUpperCase();
}

export interface CustomTopicValidationResult {
  ok: boolean;
  topic?: Topic;
  titleError?: string;
  itemErrors: [string | null, string | null, string | null, string | null];
  generalError?: string;
}

export function validateCustomTopic(
  rawTitle: string,
  rawItems: [string, string, string, string]
): CustomTopicValidationResult {
  const title = rawTitle.trim();
  const trimmedItems = rawItems.map((s) => s.trim()) as [string, string, string, string];
  const itemErrors: [string | null, string | null, string | null, string | null] = [
    null,
    null,
    null,
    null,
  ];
  let titleError: string | undefined;

  if (!title) {
    titleError = 'Enter a topic title.';
  } else if (title.length > MAX_CUSTOM_TITLE_LENGTH) {
    titleError = `Keep title under ${MAX_CUSTOM_TITLE_LENGTH} characters.`;
  }

  const seenLower = new Map<string, number>();

  for (let i = 0; i < 4; i++) {
    const val = trimmedItems[i];
    if (!val) {
      itemErrors[i] = `Item ${i + 1} cannot be empty.`;
      continue;
    }
    if (val.length > MAX_CUSTOM_ITEM_LENGTH) {
      itemErrors[i] = `Max ${MAX_CUSTOM_ITEM_LENGTH} characters.`;
      continue;
    }
    const lower = val.toLowerCase();
    if (seenLower.has(lower)) {
      itemErrors[i] = 'Duplicate item name.';
      const firstIdx = seenLower.get(lower)!;
      if (!itemErrors[firstIdx]) {
        itemErrors[firstIdx] = 'Duplicate item name.';
      }
    } else {
      seenLower.set(lower, i);
    }
  }

  const hasErrors = Boolean(titleError) || itemErrors.some(Boolean);
  if (hasErrors) {
    return {
      ok: false,
      titleError,
      itemErrors,
      generalError: 'Fix the highlighted fields to build your custom chit pack.',
    };
  }

  const items = trimmedItems.map((label, idx): TopicItem => ({
    id: `custom-${idx}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    label,
    iconKey: 'custom-star',
    accentColor: CUSTOM_ACCENTS[idx],
  })) as [TopicItem, TopicItem, TopicItem, TopicItem];

  return {
    ok: true,
    itemErrors,
    topic: {
      id: `custom-${Date.now()}`,
      title,
      isCustom: true,
      items,
    },
  };
}

export function loadSavedCustomTopics(): Topic[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TOPICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is Topic =>
        Boolean(t) &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        Array.isArray(t.items) &&
        t.items.length === 4
    );
  } catch {
    return [];
  }
}

export function saveCustomTopicToStorage(topic: Topic): Topic[] {
  const existing = loadSavedCustomTopics();
  // Replace if same title (case-insensitive) or same id, otherwise prepend (cap at 6 saved)
  const filtered = existing.filter(
    (t) => t.id !== topic.id && t.title.toLowerCase() !== topic.title.toLowerCase()
  );
  const next = [{ ...topic, isCustom: true }, ...filtered].slice(0, 6);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_TOPICS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteSavedCustomTopic(topicId: string): Topic[] {
  const next = loadSavedCustomTopics().filter((t) => t.id !== topicId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_TOPICS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}
