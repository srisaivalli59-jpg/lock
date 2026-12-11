import type { SoloPersonalBests } from './types';

const STORAGE_KEY = 'lock_solo_personal_bests_v1';

export const DEFAULT_SOLO_BESTS: SoloPersonalBests = {
  bestTotalMs: null,
  fastestRoundMs: null,
  bestReactionMs: null,
  cleanRunsCompleted: 0,
};

export function loadSoloBests(): SoloPersonalBests {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SOLO_BESTS };
    const parsed = JSON.parse(raw) as Partial<SoloPersonalBests>;
    return {
      bestTotalMs: typeof parsed.bestTotalMs === 'number' ? parsed.bestTotalMs : null,
      fastestRoundMs: typeof parsed.fastestRoundMs === 'number' ? parsed.fastestRoundMs : null,
      bestReactionMs: typeof parsed.bestReactionMs === 'number' ? parsed.bestReactionMs : null,
      cleanRunsCompleted: typeof parsed.cleanRunsCompleted === 'number' ? parsed.cleanRunsCompleted : 0,
    };
  } catch {
    return { ...DEFAULT_SOLO_BESTS };
  }
}

export function saveSoloRunResult(params: {
  totalMs: number;
  roundTimesMs: number[];
  bestReactionMs: number | null;
  falseLocks: number;
}): SoloPersonalBests {
  const current = loadSoloBests();
  const minRound = params.roundTimesMs.length > 0 ? Math.min(...params.roundTimesMs) : null;

  const updated: SoloPersonalBests = {
    bestTotalMs:
      params.falseLocks === 0
        ? current.bestTotalMs === null
          ? params.totalMs
          : Math.min(current.bestTotalMs, params.totalMs)
        : current.bestTotalMs,
    fastestRoundMs:
      minRound !== null
        ? current.fastestRoundMs === null
          ? minRound
          : Math.min(current.fastestRoundMs, minRound)
        : current.fastestRoundMs,
    bestReactionMs:
      params.bestReactionMs !== null
        ? current.bestReactionMs === null
          ? params.bestReactionMs
          : Math.min(current.bestReactionMs, params.bestReactionMs)
        : current.bestReactionMs,
    cleanRunsCompleted: current.cleanRunsCompleted + (params.falseLocks === 0 ? 1 : 0),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function formatDurationMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—';
  const sec = ms / 1000;
  return `${sec.toFixed(2)}s`;
}
