/**
 * Watercolor Card Artwork & Classmate Portrait Registry with Progressive Lazy Loading
 * - Eagerly bundles ONLY default Fruits pack (mango, apple, banana, orange) and 3 classmate portraits (Priya, Golu, Amit) for instant Home rendering.
 * - Dynamically imports (`import()`) the remaining 24 topic card PNGs on demand or when preloaded in the Notebook Bottom Sheet.
 */

import priyaImg from '../assets/priya.png';
import goluImg from '../assets/golu.png';
import amitImg from '../assets/amit.png';

// Eagerly bundled default Fruits pack
import mangoImg from '../assets/mango.png';
import appleImg from '../assets/apple.png';
import bananaImg from '../assets/banana.png';
import orangeImg from '../assets/orange.png';

export interface ArtworkItemDescriptor {
  id?: string;
  itemId?: string;
  iconKey?: string;
  label?: string;
}

/**
 * Classmate avatar portrait lookup by avatarKey (`priya`, `golu`, `amit`).
 */
export const CLASSMATE_PORTRAIT_URLS: Readonly<Record<string, string>> = {
  priya: priyaImg,
  golu: goluImg,
  amit: amitImg,
};

export function getClassmatePortraitUrl(avatarKey?: string | null): string | null {
  if (!avatarKey) return null;
  const key = avatarKey.trim().toLowerCase();
  return CLASSMATE_PORTRAIT_URLS[key] ?? null;
}

export function getBotPortraitUrl(avatarKey?: string | null, name?: string | null): string | null {
  return getClassmatePortraitUrl(avatarKey) ?? getClassmatePortraitUrl(name);
}

// Runtime resolved URL cache (pre-seeded with the eager Fruits pack)
const resolvedArtworkCache = new Map<string, string>([
  ['mango', mangoImg],
  ['apple', appleImg],
  ['banana', bananaImg],
  ['orange', orangeImg],
]);

const inFlightLoaders = new Map<string, Promise<string | null>>();
const cacheListeners = new Set<() => void>();

function notifyCacheListeners(): void {
  for (const listener of cacheListeners) {
    listener();
  }
}

export function subscribeArtworkCache(listener: () => void): () => void {
  cacheListeners.add(listener);
  return () => {
    cacheListeners.delete(listener);
  };
}

// Dynamic asset loaders for the remaining 24 watercolor PNGs across 6 figurative packs
const LAZY_ARTWORK_LOADERS: Readonly<Record<string, () => Promise<{ default: string }>>> = {
  // 2. Indian Street Food
  'pani-puri': () => import('../assets/pani-puri.png'),
  'pani puri': () => import('../assets/pani-puri.png'),
  samosa: () => import('../assets/samosa.png'),
  'vada-pav': () => import('../assets/vada-pav.png'),
  'vada pav': () => import('../assets/vada-pav.png'),
  jalebi: () => import('../assets/jalebi.png'),

  // 3. Animals
  tiger: () => import('../assets/tiger.png'),
  elephant: () => import('../assets/elephant.png'),
  peacock: () => import('../assets/peacock.png'),
  monkey: () => import('../assets/monkey.png'),

  // 5. Sports
  cricket: () => import('../assets/cricket.png'),
  kabaddi: () => import('../assets/kabaddi.png'),
  football: () => import('../assets/football.png'),
  badminton: () => import('../assets/badminton.png'),

  // 6. Retro School
  chalk: () => import('../assets/chalk.png'),
  tiffin: () => import('../assets/tiffin.png'),
  'slam-book': () => import('../assets/slam-book.png'),
  'slam book': () => import('../assets/slam-book.png'),
  compass: () => import('../assets/compass.png'),
};

const TOPIC_PACK_KEYS: Readonly<Record<string, readonly string[]>> = {
  fruits: ['mango', 'apple', 'banana', 'orange'],
  'street-food': ['pani-puri', 'samosa', 'vada-pav', 'jalebi'],
  animals: ['tiger', 'elephant', 'peacock', 'monkey'],
  sports: ['cricket', 'kabaddi', 'football', 'badminton'],
  'retro-school': ['chalk', 'tiffin', 'slam-book', 'compass'],
};

function resolveCanonicalKey(item: ArtworkItemDescriptor): string | null {
  const candidates = [item.id, item.itemId, item.iconKey, item.label];
  for (const raw of candidates) {
    if (!raw) continue;
    const key = raw.trim().toLowerCase();
    if (resolvedArtworkCache.has(key) || key in LAZY_ARTWORK_LOADERS) {
      return key;
    }
  }
  return null;
}

/**
 * Returns true if the item has a dedicated hand-painted watercolor PNG asset
 * (either already cached in memory or available via lazy loader).
 */
export function hasCardArtworkAsset(item: ArtworkItemDescriptor): boolean {
  return resolveCanonicalKey(item) !== null;
}

/**
 * Synchronously returns the cached watercolor PNG URL if already loaded, or null if still loading / SVG-backed.
 */
export function getCardArtworkUrl(item: ArtworkItemDescriptor): string | null {
  const key = resolveCanonicalKey(item);
  if (!key) return null;
  return resolvedArtworkCache.get(key) ?? null;
}

/**
 * Asynchronously loads and caches the watercolor PNG for an item.
 */
export function loadItemArtwork(item: ArtworkItemDescriptor): Promise<string | null> {
  const key = resolveCanonicalKey(item);
  if (!key) return Promise.resolve(null);

  const cached = resolvedArtworkCache.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightLoaders.get(key);
  if (existing) return existing;

  const loader = LAZY_ARTWORK_LOADERS[key];
  if (!loader) return Promise.resolve(null);

  const promise = loader()
    .then((mod) => {
      const url = mod.default;
      resolvedArtworkCache.set(key, url);
      inFlightLoaders.delete(key);
      notifyCacheListeners();
      return url;
    })
    .catch(() => {
      inFlightLoaders.delete(key);
      return null;
    });

  inFlightLoaders.set(key, promise);
  return promise;
}

/**
 * Preloads all 4 card illustrations for a topic pack id (e.g. when hovering/tapping a topic in the Bottom Sheet).
 */
export function preloadTopicPackArtwork(topicId: string): Promise<void> {
  const keys = TOPIC_PACK_KEYS[topicId];
  if (!keys || keys.length === 0) return Promise.resolve();
  return Promise.all(keys.map((iconKey) => loadItemArtwork({ iconKey }))).then(() => undefined);
}
