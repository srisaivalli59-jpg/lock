import React, { useEffect } from 'react';
import {
  STAMP_CATALOG,
  getDailyChallengeForDate,
  getLevelInfo,
  getLocalDateKey,
  getUnlockedStampCount,
  isDailyChallengeCompleted,
  type PlayerProgression,
} from '../game/progression';
import type { GameMode, Topic } from '../game/types';
import type { DeskTheme, PlayerProfile } from '../utils/themeStorage';
import { CardArtworkVisual } from './CardArtworkImg';
import { DeskBackdrop } from './DeskBackdrop';
import {
  AvatarSketchSvg,
  HomeMarginDoodles,
  PencilMusicNoteSvg,
  PencilSpeakerSvg,
  TitleLockupSvg,
} from './Doodles';

interface TitleScreenProps {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  selectedTopic: Topic;
  disableKeyboardStart: boolean;
  progression: PlayerProgression;
  playerProfile: PlayerProfile;
  deskTheme: DeskTheme;
  reducedMotion: boolean;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onOpenHowToPlay: () => void;
  onOpenStampBook: () => void;
  onOpenSetupSheet: () => void;
  onReplayIntro: () => void;
  onPrimaryStart: () => void;
}

const PREVIEW_FAN_ANGLES = [-5, -1.5, 1.5, 5] as const;

export function TitleScreen({
  selectedMode,
  onSelectMode,
  selectedTopic,
  disableKeyboardStart,
  progression,
  playerProfile,
  deskTheme,
  reducedMotion,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onOpenHowToPlay,
  onOpenStampBook,
  onOpenSetupSheet,
  onReplayIntro,
  onPrimaryStart,
}: TitleScreenProps) {
  const levelInfo = getLevelInfo(progression.xp);
  const todayKey = getLocalDateKey();
  const dailyChallenge = getDailyChallengeForDate(todayKey);
  const dailyDone = isDailyChallengeCompleted(progression, todayKey);
  const unlockedStampCount = getUnlockedStampCount(progression);

  // Enter / Space on Title Screen triggers primary Start CTA (disabled while any modal or bottom sheet is open)
  useEffect(() => {
    if (disableKeyboardStart) return;
    const readyAt = Date.now() + 260;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || Date.now() < readyAt) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onPrimaryStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disableKeyboardStart, onPrimaryStart]);

  const primaryCtaLabel =
    selectedMode === 'bots'
      ? 'Play Vs. Bots'
      : selectedMode === 'online'
        ? 'Open Online Room'
        : 'Start 5-Round Speed-Run';

  return (
    <DeskBackdrop theme={deskTheme} reducedMotion={reducedMotion}>
      <div
        data-testid="title-scroll-container"
        className="title-scroll-container w-full h-[100dvh] overflow-hidden"
      >
        {/* Single-Screen Ruled Notebook Sheet Locked to 100dvh (Zero Vertical Webpage Scroll) */}
        <div className="notebook-paper w-full h-[100dvh] md:max-w-[780px] lg:max-w-[820px] mx-auto md:border-x-[3px] md:border-stone-900 md:shadow-[0_18px_42px_rgba(12,10,8,0.58)] relative overflow-hidden">
          <section
            data-testid="title-home-section"
            aria-label="Home"
            className="title-home-section w-full h-[100dvh] px-3.5 sm:px-8 pl-9 sm:pl-16 flex flex-col justify-between relative overflow-hidden"
          >
            {/* Subtle Low-Opacity Hand-Drawn Pencil Margin Doodles */}
            <HomeMarginDoodles deskTheme={deskTheme} />

            {/* 1. Compact Top Utility Bar: Avatar + Rank/Title & Streak Pill + Replay, Rules & Audio */}
            <div className="relative z-10 shrink-0 flex items-center justify-between gap-1 sm:gap-2 pt-0.5">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <button
                  type="button"
                  data-testid="rank-streak-pill"
                  onClick={onOpenStampBook}
                  title={`Level ${levelInfo.level} ${playerProfile.benchTitle} · ${progression.xp} XP · Open Stamp Book`}
                  className="notebook-tap-card rounded-full border-2 border-stone-900 bg-[#FFFDF7]/95 hover:bg-amber-50 pl-1.5 pr-2.5 sm:px-3 py-1 min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-1.5 shadow-[2px_2px_0_#1C1917] shrink-0 whitespace-nowrap"
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-stone-900 bg-[#FAF6EA] overflow-hidden inline-flex items-center justify-center shrink-0">
                    <AvatarSketchSvg avatarKey={playerProfile.avatarId} className="w-full h-full" />
                  </span>
                  <span className="font-mono font-bold text-[10.5px] sm:text-xs text-stone-900">
                    Lv. {levelInfo.level}
                  </span>
                  <span
                    data-testid="home-bench-title"
                    className="font-ui font-bold text-[10.5px] sm:text-xs text-stone-800"
                  >
                    {playerProfile.benchTitle}
                  </span>
                  <span className="font-mono text-stone-400 text-[10px]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="font-mono font-bold text-[10.5px] sm:text-xs text-red-700"
                    aria-label={`${progression.winStreak} win streak`}
                  >
                    🔥{progression.winStreak}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="replay-intro-button"
                  onClick={onReplayIntro}
                  title="Replay 16 Parchi Thap opening intro"
                  aria-label="Replay 16 Parchi Thap opening intro"
                  className="rounded-lg font-mono font-bold text-xs text-stone-600 hover:text-stone-900 hover:bg-amber-100/70 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shrink-0 transition-colors"
                >
                  ↺
                </button>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenHowToPlay}
                  className="pencil-btn font-ui font-bold tracking-tight px-2.5 py-1 text-[10.5px] sm:text-xs text-stone-900 min-h-[34px] sm:min-h-[38px] whitespace-nowrap"
                >
                  Rules
                </button>
                <button
                  type="button"
                  data-testid="music-toggle-button"
                  onClick={onToggleMusic}
                  aria-pressed={musicEnabled}
                  aria-label={musicEnabled ? 'Turn background music off' : 'Turn background music on'}
                  title={musicEnabled ? 'Music: On' : 'Music: Off'}
                  className="pencil-btn w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center"
                >
                  <PencilMusicNoteSvg enabled={musicEnabled && !muted} className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                  title={muted ? 'Master/SFX: Muted' : 'Master/SFX: On'}
                  className="pencil-btn w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center"
                >
                  <PencilSpeakerSvg muted={muted} className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* 2. Center Hero Stack: Unclipped LOCK! Banner + Crimson Seal, Tagline, 4 Dog-Eared Preview Cards, Mode Tabs, & Daily Strip */}
            <div className="title-home-hero relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center w-full max-w-[540px] mx-auto pt-2 sm:pt-3 pb-1">
              <div className="w-full flex justify-center pt-1 overflow-visible">
                <TitleLockupSvg className="title-home-lockup w-full max-w-[clamp(215px,31dvh,356px)] h-auto overflow-visible" />
              </div>
              <p className="mt-1 font-hand font-medium text-[12.5px] sm:text-[15px] text-stone-700 max-w-md leading-snug">
                Pass chits clockwise, bluff your friends, and slap the desk first with 4 matching parchis.
              </p>

              {/* Interactive Fanned Dog-Eared Preview Chits of Selected Topic */}
              <div
                className="title-home-chits mt-[clamp(0.45rem,1.6dvh,1.1rem)] pb-2 flex items-end justify-center -space-x-1 sm:space-x-0 sm:gap-2"
                aria-label={`Preview chits for ${selectedTopic.title}`}
              >
                {selectedTopic.items.map((item, idx) => {
                  const rot = PREVIEW_FAN_ANGLES[idx] ?? 0;
                  const y = Math.abs(idx - 1.5) * 3.5;
                  return (
                    <div
                      key={item.id}
                      style={
                        {
                          '--chit-y': `${y}px`,
                          '--chit-rot': `${rot}deg`,
                        } as React.CSSProperties
                      }
                      className="title-home-chit chit-paper chit-dog-ear w-[74px] h-[98px] sm:w-[92px] sm:h-[118px] rounded-xl border-2 border-stone-900 px-1.5 py-1.5 sm:px-2 sm:py-2 flex flex-col items-center justify-between gap-0.5 cursor-default select-none overflow-hidden"
                    >
                      <span className="shrink-0 font-mono text-[9px] sm:text-[9.5px] font-semibold leading-none text-stone-400 self-start">
                        0{idx + 1}
                      </span>
                      <CardArtworkVisual
                        item={item}
                        deskTheme={deskTheme}
                        sizeClass="title-home-chit-art flex-1 min-h-0 w-full max-w-[50px] max-h-[50px] sm:max-w-[62px] sm:max-h-[62px]"
                        fallbackSizeClass="title-home-chit-art flex-1 min-h-0 w-[44px] h-[44px] sm:w-[56px] sm:h-[56px] max-w-full max-h-full"
                      />
                      <span
                        className="shrink-0 font-hand font-semibold text-[10px] sm:text-[11.5px] tracking-[-0.01em] leading-tight truncate w-full text-center"
                        style={{ color: '#1C1917' }}
                      >
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Mode Selector + Daily Challenge Strip */}
              <div className="title-home-actions mt-[clamp(0.6rem,1.9dvh,1.25rem)] w-full space-y-2">
                <div
                  className="grid grid-cols-3 gap-1.5 sm:gap-2"
                  role="tablist"
                  aria-label="Choose Game Mode"
                >
                  {(
                    [
                      { id: 'bots', label: 'Vs. Bots' },
                      { id: 'online', label: 'Online Room' },
                      { id: 'solo', label: 'Solo Speed-Run' },
                    ] as const
                  ).map((m) => {
                    const active = selectedMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectMode(m.id)}
                        className={`notebook-tap-card rounded-xl font-ui font-bold tracking-tight px-1 sm:px-2.5 py-2 text-[10.5px] sm:text-sm border-2 border-stone-900 min-h-[40px] whitespace-nowrap ${
                          active
                            ? 'bg-stone-900 text-amber-50 shadow-[2px_2px_0_#57534E] -translate-y-0.5'
                            : 'bg-[#FFFDF7] text-stone-900 hover:bg-amber-50'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {/* Single Compact Masking-Tape Daily Challenge Strip */}
                <button
                  type="button"
                  data-testid="daily-challenge-strip"
                  onClick={onOpenStampBook}
                  className="masking-tape-strip w-full rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-amber-100/95 transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-1.5 sm:gap-2">
                    <span className="font-mono text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider bg-stone-900 text-amber-100 rounded-md px-1.5 py-0.5 shrink-0">
                      Daily
                    </span>
                    <span className="font-hand font-semibold text-[11px] sm:text-xs text-stone-900 truncate">
                      {dailyChallenge.title}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold text-[10px] sm:text-[11px] shrink-0 whitespace-nowrap ${
                      dailyDone ? 'text-emerald-800' : 'text-red-700'
                    }`}
                  >
                    {dailyDone ? '✓ Done' : `+${dailyChallenge.xpReward} XP`}
                  </span>
                </button>
              </div>
            </div>

            {/* 3. Single-Row Bottom Thumb Dock: Play CTA + Topics & Setup + Stamps X/16 */}
            <div
              data-testid="home-bottom-dock"
              className="relative z-10 shrink-0 w-full max-w-[540px] mx-auto pt-1 space-y-2"
            >
              {/* Primary Tactile Crimson Rubber-Stamp CTA */}
              <button
                type="button"
                data-start="true"
                onClick={onPrimaryStart}
                className="crimson-stamp-btn font-ui font-bold uppercase tracking-wide w-full py-2.5 sm:py-3.5 px-5 text-base sm:text-xl min-h-[48px] sm:min-h-[54px]"
              >
                {primaryCtaLabel}
              </button>

              {/* Secondary Dock Row: Topics & Setup + Stamps X/16 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="open-setup-sheet-btn"
                  onClick={onOpenSetupSheet}
                  aria-label={`Open Topics and Setup. Active topic: ${selectedTopic.title}`}
                  className="notebook-tap-card rounded-xl border-2 border-stone-900 bg-[#FFFDF7] hover:bg-amber-50 px-2 sm:px-3 py-2 min-h-[42px] flex items-center justify-between gap-1 text-stone-900 shadow-[2px_2px_0_#1C1917]"
                >
                  <span className="font-ui font-bold tracking-tight text-[11px] sm:text-sm whitespace-nowrap">
                    Topics &amp; Setup
                  </span>
                  <span className="rounded-lg bg-amber-100 border border-stone-900/35 px-1.5 py-0.5 font-mono font-semibold text-[9.5px] sm:text-[11px] text-stone-800 truncate max-w-[76px] sm:max-w-[120px]">
                    {selectedTopic.title}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="dock-stamp-book-btn"
                  onClick={onOpenStampBook}
                  aria-label={`Open Teacher's Stamp Book (${unlockedStampCount} of ${STAMP_CATALOG.length} unlocked)`}
                  className="notebook-tap-card rounded-xl border-2 border-stone-900 bg-[#FFFDF7] hover:bg-amber-50 px-3 py-2 min-h-[42px] flex items-center justify-between gap-1.5 text-stone-900 shadow-[2px_2px_0_#1C1917]"
                >
                  <span className="font-ui font-bold tracking-tight text-xs sm:text-sm inline-flex items-center gap-1 whitespace-nowrap">
                    <span className="text-red-700" aria-hidden="true">★</span>
                    <span>Stamps</span>
                  </span>
                  <span className="rounded-lg bg-red-50 border border-red-900/35 px-1.5 py-0.5 font-mono font-bold text-[10.5px] sm:text-xs text-red-800">
                    {unlockedStampCount}/{STAMP_CATALOG.length}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </DeskBackdrop>
  );
}
