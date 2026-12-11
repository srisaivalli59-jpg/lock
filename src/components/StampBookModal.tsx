import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  STAMP_CATALOG,
  getDailyChallengeForDate,
  getLevelInfo,
  getLocalDateKey,
  getUnlockedStampCount,
  isDailyChallengeCompleted,
  type PlayerProgression,
} from '../game/progression';
import {
  BENCH_TITLE_OPTIONS,
  PLAYER_AVATAR_OPTIONS,
  type PlayerProfile,
} from '../utils/themeStorage';
import { AvatarSketchSvg, MaskingTapeSvg, StampIconSvg } from './Doodles';

interface StampBookModalProps {
  open: boolean;
  progression: PlayerProgression;
  playerProfile?: PlayerProfile;
  onUpdatePlayerProfile?: (profile: PlayerProfile) => void;
  reducedMotion?: boolean;
  onClose: () => void;
}

export function StampBookModal({
  open,
  progression,
  playerProfile,
  onUpdatePlayerProfile,
  reducedMotion = false,
  onClose,
}: StampBookModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const levelInfo = getLevelInfo(progression.xp);
  const todayKey = getLocalDateKey();
  const daily = getDailyChallengeForDate(todayKey);
  const dailyDone = isDailyChallengeCompleted(progression, todayKey);
  const unlockedCount = getUnlockedStampCount(progression);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="stamp-book-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stamp-book-title"
          onClick={onClose}
        >
          <motion.div
            data-testid="stamp-book-modal"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className="notebook-paper rounded-2xl border-[3px] border-stone-900 shadow-[6px_6px_0_#1C1917] w-full max-w-2xl max-h-[90dvh] overflow-y-auto smooth-touch-scroll relative p-4 sm:p-6 pl-9 sm:pl-14"
          >
            <MaskingTapeSvg className="w-16 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 pointer-events-none" />

            {/* Modal Header */}
            <div className="flex items-start justify-between gap-2 border-b-2 border-stone-900/20 pb-3">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-red-700">
                  Notebook Record · {unlockedCount}/{STAMP_CATALOG.length} Stamps
                </div>
                <h2
                  id="stamp-book-title"
                  className="font-display text-2xl sm:text-3xl text-stone-900 leading-tight mt-0.5"
                >
                  Teacher&apos;s Stamp Book
                </h2>
              </div>
              <button
                type="button"
                data-testid="close-stamp-book-btn"
                onClick={onClose}
                aria-label="Close Teacher's Stamp Book"
                className="pencil-btn font-ui font-bold px-3 py-1.5 text-xs sm:text-sm text-stone-900 min-h-[38px] shrink-0"
              >
                Close
              </button>
            </div>

            {/* Player Rank, Avatar, Bench Title, XP Progress Bar & Streak Summary */}
            <div className="mt-4 sticky-note p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {playerProfile && (
                    <div className="w-10 h-10 rounded-full border-2 border-stone-900 bg-[#FFFDF7] overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                      <AvatarSketchSvg avatarKey={playerProfile.avatarId} className="w-9 h-9" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="rounded-full bg-stone-900 text-amber-100 font-mono font-bold text-xs px-2.5 py-0.5">
                        Lv.{levelInfo.level}
                      </span>
                      <span className="font-ui font-bold text-sm sm:text-base text-stone-900">
                        {levelInfo.rankTitle}
                      </span>
                      {playerProfile && (
                        <span
                          data-testid="stamp-book-bench-title"
                          className="rounded-full bg-red-100 border border-red-800/40 px-2 py-0.5 font-mono text-[10px] font-bold text-red-900"
                        >
                          {playerProfile.benchTitle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs font-bold">
                  <span className="rounded-full bg-amber-200/90 border border-stone-900/40 px-2.5 py-0.5 text-stone-900">
                    🔥 {progression.winStreak} Streak (Best {progression.bestWinStreak})
                  </span>
                </div>
              </div>

              {/* Optional inline Avatar & Bench Title quick picker */}
              {playerProfile && onUpdatePlayerProfile && (
                <div className="pt-1 border-t border-stone-900/15 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-stone-700 mr-1">
                      Avatar:
                    </span>
                    {PLAYER_AVATAR_OPTIONS.map((opt) => {
                      const active = playerProfile.avatarId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdatePlayerProfile({ ...playerProfile, avatarId: opt.id })
                          }
                          className={`rounded-xl px-2 py-1 text-[11px] font-ui font-bold border flex items-center gap-1 transition-colors ${
                            active
                              ? 'bg-stone-900 text-amber-100 border-stone-900'
                              : 'bg-white/85 text-stone-800 border-stone-900/35 hover:bg-amber-50'
                          }`}
                        >
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-stone-700 mr-1">
                      Bench Title:
                    </span>
                    {BENCH_TITLE_OPTIONS.map((title) => {
                      const active = playerProfile.benchTitle === title;
                      return (
                        <button
                          key={title}
                          type="button"
                          onClick={() =>
                            onUpdatePlayerProfile({ ...playerProfile, benchTitle: title })
                          }
                          className={`rounded-xl px-2 py-0.5 text-[10.5px] font-mono font-bold border transition-colors ${
                            active
                              ? 'bg-red-700 text-white border-stone-900'
                              : 'bg-white/85 text-stone-800 border-stone-900/35 hover:bg-amber-50'
                          }`}
                        >
                          {title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-stone-700 mb-1">
                  <span>{progression.xp} Total XP</span>
                  <span>
                    {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Lv.{levelInfo.level + 1}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/90 border border-stone-900 overflow-hidden">
                  <div
                    className="h-full bg-red-600 transition-all duration-300"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Daily Challenge Masking-Tape Strip */}
            <div className="mt-3 masking-tape-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wide text-amber-900">
                  Daily Desk Challenge
                </div>
                <div className="font-hand text-xs sm:text-sm font-semibold text-stone-900 leading-snug">
                  {daily.title}
                </div>
              </div>
              <span
                className={`rounded-full shrink-0 font-mono font-bold text-[11px] px-2.5 py-1 border ${
                  dailyDone
                    ? 'bg-emerald-100 border-emerald-800 text-emerald-900'
                    : 'bg-white/90 border-stone-900 text-red-700'
                }`}
              >
                {dailyDone ? '✓ Done' : `+${daily.xpReward} XP`}
              </span>
            </div>

            {/* 16 Hand-Drawn Rubber Stamps Grid */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STAMP_CATALOG.map((stamp) => {
                const unlockedAt = progression.unlockedStamps?.[stamp.id];
                const isUnlocked = Boolean(unlockedAt);
                return (
                  <div
                    key={stamp.id}
                    data-testid={`stamp-card-${stamp.id}`}
                    className={`rounded-2xl border-2 p-2.5 flex flex-col items-center text-center transition-colors ${
                      isUnlocked
                        ? stamp.ink === 'gold'
                          ? 'bg-amber-50/95 border-amber-800 shadow-[2px_3px_0_rgba(146,64,14,0.45)]'
                          : 'bg-red-50/90 border-red-800 shadow-[2px_3px_0_rgba(153,27,27,0.4)]'
                        : 'bg-white/75 border-dashed border-stone-400'
                    }`}
                  >
                    <div
                      className={
                        isUnlocked
                          ? reducedMotion
                            ? '-rotate-6'
                            : 'animate-stamp'
                          : 'opacity-55'
                      }
                    >
                      <StampIconSvg
                        stampId={stamp.id}
                        ink={stamp.ink}
                        unlocked={isUnlocked}
                        className="w-12 h-12"
                      />
                    </div>
                    <div
                      className={`mt-1.5 font-ui font-bold text-xs leading-tight ${
                        isUnlocked
                          ? stamp.ink === 'gold'
                            ? 'text-amber-950'
                            : 'text-red-900'
                          : 'text-stone-600'
                      }`}
                    >
                      {stamp.title}
                    </div>
                    <div className="mt-0.5 font-hand text-[10.5px] leading-snug text-stone-600">
                      {stamp.subtitle}
                    </div>
                    <div className="mt-1 font-mono text-[9.5px] font-bold uppercase tracking-wide">
                      {isUnlocked ? (
                        <span className={stamp.ink === 'gold' ? 'text-amber-700' : 'text-red-700'}>
                          ★ Stamped
                        </span>
                      ) : (
                        <span className="text-stone-400">Locked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
