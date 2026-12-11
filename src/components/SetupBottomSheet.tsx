import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDurationMs } from '../game/soloStorage';
import { STARTER_TOPICS } from '../game/topics';
import type {
  Difficulty,
  GameMode,
  HouseRulesState,
  PassingMode,
  SoloPersonalBests,
  Topic,
} from '../game/types';
import { OFFLINE_PLAYABILITY_NOTICE, ONLINE_PREVIEW_LABEL } from '../utils/onlineBackend';
import {
  BENCH_TITLE_OPTIONS,
  PLAYER_AVATAR_OPTIONS,
  type DeskTheme,
  type PlayerProfile,
} from '../utils/themeStorage';
import { CardArtworkVisual } from './CardArtworkImg';
import { preloadTopicPackArtwork } from './cardArtwork';
import { DeskThemeControls } from './DeskBackdrop';
import { AvatarSketchSvg, MaskingTapeSvg, PaperClipSvg, TopicIconSvg } from './Doodles';

interface SetupBottomSheetProps {
  open: boolean;
  onClose: () => void;
  selectedMode: GameMode;
  isOnline?: boolean;
  backendConfigured?: boolean;
  selectedTopic: Topic;
  onSelectTopic: (topic: Topic) => void;
  savedCustomTopics: Topic[];
  onDeleteCustomTopic: (topicId: string) => void;
  onOpenCustomTopic: () => void;
  passingMode: PassingMode;
  onSelectPassingMode: (pm: PassingMode) => void;
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  totalRounds: 3 | 5;
  onSelectTotalRounds: (r: 3 | 5) => void;
  soloBests: SoloPersonalBests;
  deskTheme: DeskTheme;
  onSelectDeskTheme: (theme: DeskTheme) => void;
  playerLevel?: number;
  playerProfile: PlayerProfile;
  onUpdatePlayerProfile: (profile: PlayerProfile) => void;
  houseRules: HouseRulesState;
  onUpdateHouseRules: (rules: HouseRulesState) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  leftHandMode: boolean;
  onToggleLeftHandMode: () => void;
}

export function SetupBottomSheet({
  open,
  onClose,
  selectedMode,
  isOnline = true,
  backendConfigured = false,
  selectedTopic,
  onSelectTopic,
  savedCustomTopics,
  onDeleteCustomTopic,
  onOpenCustomTopic,
  passingMode,
  onSelectPassingMode,
  difficulty,
  onSelectDifficulty,
  totalRounds,
  onSelectTotalRounds,
  soloBests,
  deskTheme,
  onSelectDeskTheme,
  playerLevel = 1,
  playerProfile,
  onUpdatePlayerProfile,
  houseRules,
  onUpdateHouseRules,
  reducedMotion,
  onToggleReducedMotion,
  leftHandMode,
  onToggleLeftHandMode,
}: SetupBottomSheetProps) {
  const dragStartYRef = useRef<number | null>(null);

  // Escape closes the bottom sheet cleanly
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

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.clientY;
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    if (dy > 55) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="setup-bottom-sheet-backdrop"
          data-testid="setup-bottom-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-end justify-center bg-stone-950/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-sheet-heading"
        >
          <motion.div
            key="setup-bottom-sheet-panel"
            data-testid="setup-bottom-sheet"
            initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
            animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
            transition={
              reducedMotion
                ? { duration: 0.12 }
                : { type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }
            }
            onClick={(e) => e.stopPropagation()}
            className="notebook-paper rounded-t-3xl w-full max-w-[540px] max-h-[84dvh] flex flex-col border-t-[3px] border-x-[2.5px] border-stone-900 shadow-[0_-10px_32px_rgba(12,10,8,0.42)] overflow-hidden"
          >
            {/* Drag Handle + Header Bar */}
            <div
              onPointerDown={handleDragPointerDown}
              onPointerUp={handleDragPointerUp}
              onPointerCancel={() => {
                dragStartYRef.current = null;
              }}
              className="shrink-0 pt-2.5 pb-2.5 px-5 pl-10 sm:pl-14 border-b-2 border-dashed border-stone-800/25 bg-[#fdfcf7]/92 cursor-grab active:cursor-grabbing"
            >
              <div className="flex justify-center mb-2">
                <span
                  aria-hidden="true"
                  className="w-11 h-1.5 rounded-full bg-stone-800/45"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="setup-sheet-heading"
                    className="font-ui font-bold uppercase tracking-tight text-base sm:text-lg text-stone-900 leading-tight"
                  >
                    Topics &amp; Match Setup
                  </h2>
                  <p className="font-mono font-semibold text-[11px] text-stone-600 truncate">
                    {selectedTopic.title} · {passingMode === 'classic' ? 'Classic Relay' : '2.0s Rush'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="close-setup-sheet-btn"
                  onClick={onClose}
                  aria-label="Close Topics and Match Setup"
                  className="pencil-btn rounded-xl w-9 h-9 flex items-center justify-center font-ui font-bold text-lg text-stone-900 shrink-0"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Internally Scrollable Sheet Content */}
            <div className="smooth-touch-scroll flex-1 overflow-y-auto px-4 sm:px-6 pl-10 sm:pl-14 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5">
              {/* 1. Topic Hub */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-ui font-bold uppercase tracking-tight text-sm sm:text-base text-stone-900">
                    Topic Hub
                  </h3>
                  {selectedMode === 'online' ? (
                    <span
                      data-testid="online-curated-only-badge"
                      className="rounded-lg border border-stone-800/35 bg-sky-50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-stone-700 whitespace-nowrap"
                    >
                      8 Curated Packs Only
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="open-custom-topic-btn"
                      onClick={onOpenCustomTopic}
                      className="pencil-btn font-ui font-bold tracking-tight px-2.5 sm:px-3 py-1.5 text-xs text-stone-900 min-h-[36px] whitespace-nowrap"
                    >
                      + Custom Topic
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                  {STARTER_TOPICS.map((topic) => {
                    const isActive = selectedTopic.id === topic.id && !selectedTopic.isCustom;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          void preloadTopicPackArtwork(topic.id);
                          onSelectTopic(topic);
                        }}
                        className={`notebook-tap-card rounded-xl font-ui px-2 sm:px-2.5 py-2 border-2 border-stone-900 text-left min-h-[46px] flex items-center gap-2 ${
                          isActive
                            ? 'bg-amber-100 shadow-[3px_3px_0_#1C1917] -translate-y-0.5'
                            : 'bg-[#fdfaf2] hover:bg-amber-50/90'
                        }`}
                      >
                        <CardArtworkVisual
                          item={topic.items[0]}
                          sizeClass="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
                          fallbackSizeClass="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
                        />
                        <span className="font-semibold tracking-tight text-xs sm:text-[13px] leading-tight text-stone-900 truncate">
                          {topic.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedMode !== 'online' && savedCustomTopics.length > 0 && (
                  <div className="mt-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-stone-600 mb-1.5">
                      Saved Custom Topics (Local Only)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {savedCustomTopics.map((topic) => {
                        const isActive = selectedTopic.id === topic.id;
                        return (
                          <div
                            key={topic.id}
                            className={`notebook-tap-card rounded-xl overflow-hidden flex items-stretch border-2 border-stone-900 ${
                              isActive
                                ? 'bg-blue-100 shadow-[3px_3px_0_#1C1917] -translate-y-0.5'
                                : 'bg-[#fdfaf2] hover:bg-blue-50/60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectTopic(topic)}
                              className="flex-1 min-w-0 px-2 py-1.5 text-left min-h-[40px] flex items-center gap-1.5"
                            >
                              <TopicIconSvg
                                iconKey="custom-star"
                                color="#2563EB"
                                label={topic.title}
                                className="w-6 h-6 shrink-0"
                              />
                              <span className="font-bold text-xs sm:text-sm leading-tight text-stone-900 truncate">
                                {topic.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCustomTopic(topic.id)}
                              aria-label={`Delete custom topic ${topic.title}`}
                              className="px-2 border-l border-stone-800/30 text-stone-600 hover:bg-red-100 hover:text-red-800 font-bold text-xs"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Passing Style */}
              <div>
                <h3 className="font-ui font-bold uppercase tracking-tight text-sm sm:text-base text-stone-900 mb-2">
                  Passing Style
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPassingMode('classic')}
                    className={`notebook-tap-card rounded-2xl font-ui p-3 border-2 border-stone-900 text-left min-h-[64px] ${
                      passingMode === 'classic'
                        ? 'bg-stone-900 text-amber-50 shadow-[3px_3px_0_#57534E]'
                        : 'bg-[#fdfaf2] text-stone-900 hover:bg-amber-50'
                    }`}
                  >
                    <div className="font-bold tracking-tight text-sm">
                      Classic Turn-Based
                    </div>
                    <div
                      className={`text-xs mt-0.5 ${
                        passingMode === 'classic' ? 'text-stone-300' : 'text-stone-600'
                      }`}
                    >
                      Clockwise relay, 1 chit at a time.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectPassingMode('rush')}
                    className={`notebook-tap-card rounded-2xl font-ui p-3 border-2 border-stone-900 text-left min-h-[64px] ${
                      passingMode === 'rush'
                        ? 'bg-stone-900 text-amber-50 shadow-[3px_3px_0_#57534E]'
                        : 'bg-[#fdfaf2] text-stone-900 hover:bg-amber-50'
                    }`}
                  >
                    <div className="font-bold tracking-tight text-sm">
                      Fast Simultaneous Rush
                    </div>
                    <div
                      className={`text-xs mt-0.5 ${
                        passingMode === 'rush' ? 'text-stone-300' : 'text-stone-600'
                      }`}
                    >
                      <span className="font-mono font-semibold">2.0s</span> stopwatch — everyone passes at{' '}
                      <span className="font-mono font-semibold">0.0s</span>!
                    </div>
                  </button>
                </div>
              </div>

              {/* 3. Bot Reflex Speed & Match Length / Online Info / Solo Personal Bests */}
              {selectedMode === 'bots' && (
                <div className="sticky-note relative p-3.5 space-y-3">
                  <MaskingTapeSvg className="w-16 h-5 absolute -top-2.5 right-6" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="font-ui text-xs font-bold tracking-tight text-stone-800 mb-1">
                        Bot Reflex Speed
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => onSelectDifficulty(d)}
                            className={`notebook-tap-card rounded-xl font-ui py-1.5 text-xs font-bold tracking-tight capitalize border-2 border-stone-900 min-h-[38px] ${
                              difficulty === d
                                ? 'bg-stone-900 text-white shadow-[2px_2px_0_#57534E]'
                                : 'bg-white text-stone-900 hover:bg-amber-50'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-ui text-xs font-bold tracking-tight text-stone-800 mb-1">
                        Match Length
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([3, 5] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => onSelectTotalRounds(r)}
                            className={`notebook-tap-card rounded-xl font-mono py-1.5 text-xs font-semibold border-2 border-stone-900 min-h-[38px] ${
                              totalRounds === r
                                ? 'bg-stone-900 text-white shadow-[2px_2px_0_#57534E]'
                                : 'bg-white text-stone-900 hover:bg-amber-50'
                            }`}
                          >
                            {r} Rounds
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="font-hand font-medium text-xs text-stone-700 leading-snug">
                    Play locally vs. Golu, Priya &amp; Amit — fair bots never peek at your hand.
                  </p>
                </div>
              )}

              {selectedMode === 'online' && (
                <div className="sticky-note-blue relative p-3.5 space-y-1.5">
                  <PaperClipSvg className="w-5 h-8 absolute -top-3 right-4 pointer-events-none" />
                  <h3 className="font-ui font-bold tracking-tight text-sm sm:text-base text-stone-900">
                    {!isOnline
                      ? 'Offline Mode Active'
                      : backendConfigured
                        ? '4-Digit Room Multiplayer'
                        : 'Pass & Play / Local Room Preview'}
                  </h3>
                  <p className="font-ui text-xs text-stone-700 leading-snug">
                    {!isOnline
                      ? OFFLINE_PLAYABILITY_NOTICE
                      : backendConfigured
                        ? 'Create a room code using any of the 8 curated packs. Preset doodle reactions only — no free-text chat or custom user topics.'
                        : `${ONLINE_PREVIEW_LABEL}. Custom topics remain strictly local in Vs. Bots & Solo Speed-Run.`}
                  </p>
                </div>
              )}

              {selectedMode === 'solo' && (
                <div className="sticky-note relative p-3.5">
                  <MaskingTapeSvg className="w-16 h-5 absolute -top-2.5 right-6" />
                  <h3 className="font-ui font-bold tracking-tight text-sm sm:text-base text-stone-900">
                    Solo Personal Bests (<span className="font-mono">5</span> Rounds)
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white/85 border border-stone-800/40 p-2">
                      <div className="font-ui text-[10.5px] font-semibold text-stone-600">
                        Best Clean Run
                      </div>
                      <div className="font-mono font-bold text-sm text-stone-900 mt-0.5">
                        {formatDurationMs(soloBests.bestTotalMs)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/85 border border-stone-800/40 p-2">
                      <div className="font-ui text-[10.5px] font-semibold text-stone-600">
                        Fastest Round
                      </div>
                      <div className="font-mono font-bold text-sm text-stone-900 mt-0.5">
                        {formatDurationMs(soloBests.fastestRoundMs)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/85 border border-stone-800/40 p-2">
                      <div className="font-ui text-[10.5px] font-semibold text-stone-600">
                        Best Reaction
                      </div>
                      <div className="font-mono font-bold text-sm text-stone-900 mt-0.5">
                        {soloBests.bestReactionMs !== null ? `${soloBests.bestReactionMs}ms` : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. Optional Classroom House Rules */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-ui font-bold uppercase tracking-tight text-sm sm:text-base text-stone-900">
                    Classroom House Rules
                  </h3>
                  <span className="font-mono text-[10px] font-bold uppercase text-stone-500">
                    Optional Spices
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="house-rule-teachers-coming"
                    role="switch"
                    aria-checked={houseRules.teachersComing}
                    onClick={() =>
                      onUpdateHouseRules({
                        ...houseRules,
                        teachersComing: !houseRules.teachersComing,
                      })
                    }
                    className={`notebook-tap-card rounded-2xl p-3 border-2 border-stone-900 text-left transition-colors ${
                      houseRules.teachersComing
                        ? 'bg-red-100/95 shadow-[3px_3px_0_#1C1917]'
                        : 'bg-[#fdfaf2] hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui font-bold text-xs sm:text-sm text-stone-900">
                        🤫 Teacher&apos;s Coming!
                      </span>
                      <span
                        className={`rounded-full font-mono text-[10px] font-bold px-2 py-0.5 border border-stone-900 ${
                          houseRules.teachersComing
                            ? 'bg-red-700 text-white'
                            : 'bg-white text-stone-700'
                        }`}
                      >
                        {houseRules.teachersComing ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-1 font-hand text-[11px] text-stone-700 leading-snug">
                      1.5s &quot;SHHH! TEACHER!&quot; freeze once per round — moving costs -1 pt!
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid="house-rule-reverse-bench"
                    role="switch"
                    aria-checked={houseRules.reverseBench}
                    onClick={() =>
                      onUpdateHouseRules({
                        ...houseRules,
                        reverseBench: !houseRules.reverseBench,
                      })
                    }
                    className={`notebook-tap-card rounded-2xl p-3 border-2 border-stone-900 text-left transition-colors ${
                      houseRules.reverseBench
                        ? 'bg-amber-100/95 shadow-[3px_3px_0_#1C1917]'
                        : 'bg-[#fdfaf2] hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui font-bold text-xs sm:text-sm text-stone-900">
                        🔄 Reverse Bench
                      </span>
                      <span
                        className={`rounded-full font-mono text-[10px] font-bold px-2 py-0.5 border border-stone-900 ${
                          houseRules.reverseBench
                            ? 'bg-stone-900 text-amber-100'
                            : 'bg-white text-stone-700'
                        }`}
                      >
                        {houseRules.reverseBench ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-1 font-hand text-[11px] text-stone-700 leading-snug">
                      Every 5 passes, the bench ring flips between clockwise and counter-clockwise.
                    </p>
                  </button>
                </div>
              </div>

              {/* 5. Player Avatar & Bench Title Picker */}
              <div className="rounded-2xl border-2 border-stone-900 bg-[#fdfaf2] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-ui font-bold uppercase tracking-tight text-xs sm:text-sm text-stone-900">
                    Student Avatar &amp; Bench Title
                  </h3>
                  <span className="font-mono text-[10.5px] font-bold text-red-700">
                    {playerProfile.benchTitle}
                  </span>
                </div>

                {/* 6 Sketched Student Avatars */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {PLAYER_AVATAR_OPTIONS.map((opt) => {
                    const active = playerProfile.avatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`avatar-option-${opt.id}`}
                        onClick={() =>
                          onUpdatePlayerProfile({ ...playerProfile, avatarId: opt.id })
                        }
                        className={`notebook-tap-card rounded-xl p-1.5 border-2 border-stone-900 flex flex-col items-center gap-1 transition-colors ${
                          active
                            ? 'bg-amber-100 shadow-[2px_2px_0_#1C1917] -translate-y-0.5'
                            : 'bg-white hover:bg-amber-50'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full border border-stone-900/40 bg-[#FAF6EA] overflow-hidden flex items-center justify-center">
                          <AvatarSketchSvg avatarKey={opt.id} className="w-7 h-7" />
                        </div>
                        <span className="font-ui font-bold text-[10.5px] text-stone-900 leading-none">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 6 Short Bench Titles */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                  {BENCH_TITLE_OPTIONS.map((title) => {
                    const active = playerProfile.benchTitle === title;
                    return (
                      <button
                        key={title}
                        type="button"
                        data-testid={`title-option-${title}`}
                        onClick={() =>
                          onUpdatePlayerProfile({ ...playerProfile, benchTitle: title })
                        }
                        className={`notebook-tap-card rounded-xl px-2.5 py-1.5 border-2 border-stone-900 font-mono font-bold text-[11px] transition-colors ${
                          active
                            ? 'bg-stone-900 text-amber-100 shadow-[2px_2px_0_#57534E]'
                            : 'bg-white text-stone-800 hover:bg-amber-50'
                        }`}
                      >
                        {title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Theme (including Lv.3 / Lv.6 / Lv.10 unlockable skins), Motion & Handedness Controls */}
              <div className="border-t border-blue-200 pt-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-ui text-xs font-bold uppercase tracking-tight text-stone-700">
                      Notebook Skins &amp; Motion
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-stone-500">
                      Player Lv.{playerLevel}
                    </span>
                  </div>
                  <DeskThemeControls
                    theme={deskTheme}
                    onSelectTheme={onSelectDeskTheme}
                    reducedMotion={reducedMotion}
                    onToggleReducedMotion={onToggleReducedMotion}
                    playerLevel={playerLevel}
                    compact
                  />
                </div>

                {/* Left-Hand Mode Toggle (mirrors LOCK! left / FAKE LOCK! right) */}
                <div className="rounded-xl border-2 border-stone-900 bg-amber-50/75 px-3 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-ui text-xs font-bold tracking-tight text-stone-900">
                      Left-Hand Mode
                    </div>
                    <p className="font-hand text-[11px] text-stone-700 leading-tight mt-0.5">
                      {leftHandMode
                        ? 'LOCK! on left · FAKE LOCK! on right'
                        : 'LOCK! on right thumb · FAKE LOCK! on left'}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="left-hand-mode-toggle"
                    role="switch"
                    aria-checked={leftHandMode}
                    onClick={onToggleLeftHandMode}
                    className={`notebook-tap-card rounded-xl font-ui font-bold text-xs px-3 py-1.5 min-h-[36px] border-2 border-stone-900 shrink-0 whitespace-nowrap transition-colors ${
                      leftHandMode
                        ? 'bg-stone-900 text-amber-50 shadow-[2px_2px_0_#57534E]'
                        : 'bg-white text-stone-900 hover:bg-amber-100'
                    }`}
                  >
                    {leftHandMode ? 'Left: ON' : 'Left: OFF'}
                  </button>
                </div>
                {/* Settings Footer with Privacy Policy Link */}
                <div className="pt-2 border-t border-dashed border-stone-800/20 flex items-center justify-between gap-2 text-[11px] text-stone-600">
                  <span className="font-mono font-medium">LOCK! v1.0 · Offline Ready</span>
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="settings-privacy-link"
                    className="font-ui font-bold text-stone-800 underline decoration-stone-400 hover:text-stone-950"
                  >
                    Privacy Policy
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
