import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FAKE_LOCK_COOLDOWN_MS,
  LOCK_IMPACT_FREEZE_MS,
  PILE_ON_WINDOW_MS,
  RUSH_BEAT_DURATION_MS,
  SUDDEN_SPEEDUP_THRESHOLD_MS,
  canPassChit,
  computeSoloPbSplit,
  getItemCounts,
  getTableShakeThreshold,
  hasFourOfAKind,
} from '../game/engine';
import { BanterRotator } from '../game/banter';
import { formatDurationMs } from '../game/soloStorage';
import { formatRoundStopwatchMMSS, stepRoundStopwatchMs } from '../game/timer';
import type { ClientGameView, SeatIndex, SoloPersonalBests } from '../game/types';
import {
  isTutorialDone,
  markTutorialDone,
  type DeskTheme,
} from '../utils/themeStorage';
import { CardArtworkVisual } from './CardArtworkImg';
import { ChitCard } from './ChitCard';
import {
  DeskBackdrop,
  DeskThemeControls,
  type ReactiveRippleEvent,
} from './DeskBackdrop';
import {
  AvatarSketchSvg,
  ClockwiseArrowSvg,
  ClockwisePassRingSvg,
  MaskingTapeSvg,
  PaperClipSvg,
  PencilMusicNoteSvg,
  PencilSpeakerSvg,
  SpiralRingsColumn,
  StopwatchSvg,
  TableShakeBadgeSvg,
} from './Doodles';
import { PlayerSeatBadge } from './PlayerSeatBadge';
import { RoughHighlight } from './SketchEffects';
import { soundEngine } from '../audio/soundEngine';

interface GameTableProps {
  view: ClientGameView;
  tooltipMsg: string | null;
  muted: boolean;
  musicEnabled: boolean;
  pingMs?: number;
  clockOffsetMs?: number;
  paused?: boolean;
  deskTheme: DeskTheme;
  onSelectDeskTheme: (theme: DeskTheme) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  leftHandMode?: boolean;
  playerLevel?: number;
  soloBests: SoloPersonalBests;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onOpenHowToPlay: () => void;
  onPauseOrExit: () => void;
  onSelectChit: (chitId: string) => void;
  onPressLockOrSlap: () => void;
  onPressFakeLock: () => void;
}

const AUTO_SORT_STORAGE_KEY = 'lock_auto_sort_v1';
const INTENTIONAL_TAP_MAX_SLOP_PX = 16;

function loadAutoSortPref(): boolean {
  try {
    return window.localStorage.getItem(AUTO_SORT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function triggerHapticPulse(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}

export function GameTable({
  view,
  tooltipMsg,
  muted,
  musicEnabled,
  pingMs,
  clockOffsetMs = 0,
  paused = false,
  deskTheme,
  onSelectDeskTheme,
  reducedMotion,
  onToggleReducedMotion,
  leftHandMode = false,
  playerLevel = 1,
  soloBests,
  onToggleMute,
  onToggleMusic,
  onOpenHowToPlay,
  onPauseOrExit,
  onSelectChit,
  onPressLockOrSlap,
  onPressFakeLock,
}: GameTableProps) {
  // Smooth local ticker ONLY during active play/slap phases (zero idle re-render churn on modals)
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [shaking, setShaking] = useState(false);
  const [impactFreeze, setImpactFreeze] = useState(false);
  const [screenFlashTone, setScreenFlashTone] = useState<'crimson' | 'amber' | null>(null);
  const [rippleEvent, setRippleEvent] = useState<ReactiveRippleEvent | null>(null);
  const [autoSort, setAutoSort] = useState<boolean>(() => loadAutoSortPref());
  const [hasPassedThisMatch, setHasPassedThisMatch] = useState(false);
  const [tutorialDone, setTutorialDone] = useState<boolean>(() => isTutorialDone());
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);
  const [seatReactions, setSeatReactions] = useState<Partial<Record<SeatIndex, string>>>({});
  const reactionTimersRef = useRef<Partial<Record<SeatIndex, ReturnType<typeof setTimeout>>>>({});
  const banterRef = useRef<BanterRotator>(new BanterRotator());
  const passCountRef = useRef(0);
  const speedUpChimedRoundRef = useRef<number | null>(null);
  const fakeBtnPointerStartRef = useRef<{ x: number; y: number } | null>(null);

  // Pause-safe live Round Stopwatch (resets cleanly every round; freezes when Pause or Round Results open)
  const [roundElapsedMs, setRoundElapsedMs] = useState<number>(0);
  const lastStopwatchTickRef = useRef<number>(Date.now());
  const isRoundStopwatchRunning =
    !paused && (view.phase === 'playing' || view.phase === 'slap_open');

  useEffect(() => {
    setRoundElapsedMs(0);
    lastStopwatchTickRef.current = Date.now();
    speedUpChimedRoundRef.current = null;
  }, [view.currentRound, view.roundStartedAt]);

  useEffect(() => {
    if (!isRoundStopwatchRunning) return;
    lastStopwatchTickRef.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const delta = now - lastStopwatchTickRef.current;
      lastStopwatchTickRef.current = now;
      setRoundElapsedMs((prev) => stepRoundStopwatchMs(prev, delta, true));
    }, 250);
    return () => clearInterval(id);
  }, [isRoundStopwatchRunning]);

  // Trigger 25-second Sudden Speed-Up chime once per round
  const isSuddenSpeedUp =
    view.phase === 'playing' && roundElapsedMs >= SUDDEN_SPEEDUP_THRESHOLD_MS;

  useEffect(() => {
    if (isSuddenSpeedUp && speedUpChimedRoundRef.current !== view.currentRound) {
      speedUpChimedRoundRef.current = view.currentRound;
      soundEngine.playSuddenSpeedUpChime();
    }
  }, [isSuddenSpeedUp, view.currentRound]);

  const showReactionForSeat = (seatIdx: SeatIndex, text: string, durationMs = 2100) => {
    const existing = reactionTimersRef.current[seatIdx];
    if (existing) clearTimeout(existing);
    setSeatReactions((prev) => ({ ...prev, [seatIdx]: text }));
    reactionTimersRef.current[seatIdx] = setTimeout(() => {
      setSeatReactions((prev) => {
        if (prev[seatIdx] !== text) return prev;
        const next = { ...prev };
        delete next[seatIdx];
        return next;
      });
      delete reactionTimersRef.current[seatIdx];
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      for (const timer of Object.values(reactionTimersRef.current)) {
        if (timer) clearTimeout(timer);
      }
    };
  }, []);

  // Reset Round 1 swipe-up hint when starting a fresh match
  useEffect(() => {
    if (view.currentRound === 1 && view.phase === 'playing' && view.log.length <= 2) {
      setHasPassedThisMatch(false);
      passCountRef.current = 0;
    }
  }, [view.currentRound, view.phase, view.log.length]);

  const handleDismissTutorial = () => {
    markTutorialDone();
    setTutorialDone(true);
  };

  const handleSelectChitWithHint = (chitId: string) => {
    setHasPassedThisMatch(true);
    onSelectChit(chitId);
  };

  const handlePressLockOrSlapWithFeedback = () => {
    if (!tutorialDone) {
      handleDismissTutorial();
    }
    triggerHapticPulse([28, 35, 55]);
    onPressLockOrSlap();
  };

  const handlePressFakeLockWithFeedback = () => {
    if (!tutorialDone) {
      handleDismissTutorial();
    }
    triggerHapticPulse(25);
    onPressFakeLock();
  };

  const handleToggleAutoSort = () => {
    setAutoSort((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(AUTO_SORT_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const mySeatForClock = view.seats[view.viewerSeat];
  const syncedNowForClock = nowMs + clockOffsetMs;
  const hasTransientClock =
    view.passingMode === 'rush' ||
    view.mode === 'solo' ||
    view.phase === 'slap_open' ||
    (view.teacherFreezeUntil ?? 0) > syncedNowForClock ||
    (mySeatForClock?.fakeLockCooldownUntil ?? 0) > syncedNowForClock ||
    (mySeatForClock?.lockStunUntil ?? 0) > syncedNowForClock ||
    (view.activeBluff !== null && view.activeBluff.expiresAt > syncedNowForClock) ||
    (view.lastStamp !== null && syncedNowForClock - view.lastStamp.createdAt < 1950) ||
    (view.lastPassAnimation !== null &&
      syncedNowForClock - view.lastPassAnimation.createdAt < 450);

  const isClockActive =
    !paused &&
    (view.phase === 'playing' || view.phase === 'slap_open') &&
    hasTransientClock;

  const wakeKey = `${view.lastStamp?.id ?? ''}:${view.lastPassAnimation?.id ?? ''}:${mySeatForClock?.fakeLockCooldownUntil ?? 0}:${mySeatForClock?.lockStunUntil ?? 0}:${view.activeBluff?.expiresAt ?? 0}:${view.teacherFreezeUntil ?? 0}:${view.phase}:${paused}`;

  useEffect(() => {
    setNowMs(Date.now());
  }, [wakeKey]);

  useEffect(() => {
    if (!isClockActive) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 65);
    return () => clearInterval(id);
  }, [isClockActive]);

  // Trigger brief table shake, 90ms impact freeze, screen-edge flash, and classmate banter bubbles
  const lastStampId = view.lastStamp?.id;
  const lastStampType = view.lastStamp?.type;
  const lastStampSeat = view.lastStamp?.seatIndex;
  const lastStampBySeat = view.lastStamp?.bySeatIndex;
  useEffect(() => {
    if (!lastStampId || !lastStampType) return;

    let shakeTimer: ReturnType<typeof setTimeout> | null = null;
    let freezeTimer: ReturnType<typeof setTimeout> | null = null;
    let flashTimer: ReturnType<typeof setTimeout> | null = null;

    if (lastStampType === 'table_shake' || lastStampType === 'lock_called') {
      setShaking(true);
      shakeTimer = setTimeout(() => setShaking(false), 420);
    }

    if (lastStampType === 'lock_called') {
      setImpactFreeze(true);
      setScreenFlashTone('crimson');
      triggerHapticPulse([35, 30, 65]);
      freezeTimer = setTimeout(() => setImpactFreeze(false), LOCK_IMPACT_FREEZE_MS);
      flashTimer = setTimeout(() => setScreenFlashTone(null), 320);
    } else if (lastStampType === 'bluff_lunge') {
      setScreenFlashTone('amber');
      flashTimer = setTimeout(() => setScreenFlashTone(null), 260);
    } else if (
      lastStampType === 'false_lock' ||
      lastStampType === 'baited' ||
      lastStampType === 'bluff_failed' ||
      lastStampType === 'teacher_caught'
    ) {
      setScreenFlashTone('crimson');
      flashTimer = setTimeout(() => setScreenFlashTone(null), 280);
      if (lastStampType === 'bluff_failed') {
        soundEngine.playBluffBackfireBuzz();
      }
    }

    const tone =
      lastStampType === 'lock_called'
        ? 'lock'
        : lastStampType === 'bluff_lunge'
          ? 'bluff'
          : lastStampType === 'table_shake'
            ? 'shake'
            : 'penalty';

    setRippleEvent({ id: lastStampId, tone });
    const rippleTimer = setTimeout(() => {
      setRippleEvent((cur) => (cur?.id === lastStampId ? null : cur));
    }, 660);

    // Pop expressive classmate speech bubbles using the 25+ line BanterRotator
    const opponentSeats = ([0, 1, 2, 3] as SeatIndex[]).filter((idx) => idx !== view.viewerSeat);
    const banter = banterRef.current;

    if (lastStampType === 'bluff_lunge' && lastStampSeat !== undefined && lastStampSeat !== null) {
      if (lastStampSeat !== view.viewerSeat) {
        const persona = view.seats[lastStampSeat]?.botPersona ?? 'bluffer';
        showReactionForSeat(lastStampSeat, banter.pick(persona, 'bluff_lunge'), 1850);
      }
      const skeptic = opponentSeats.find((idx) => idx !== lastStampSeat);
      if (skeptic !== undefined) {
        const persona = view.seats[skeptic]?.botPersona ?? 'cautious';
        showReactionForSeat(skeptic, banter.pick(persona, 'false_lock'), 1950);
      }
    } else if (lastStampType === 'baited' && lastStampSeat !== undefined && lastStampSeat !== null) {
      if (lastStampSeat !== view.viewerSeat) {
        const persona = view.seats[lastStampSeat]?.botPersona ?? 'speedy';
        showReactionForSeat(lastStampSeat, banter.pick(persona, 'baited'), 2050);
      }
      if (lastStampBySeat !== undefined && lastStampBySeat !== view.viewerSeat) {
        const persona = view.seats[lastStampBySeat]?.botPersona ?? 'bluffer';
        showReactionForSeat(lastStampBySeat, banter.pick(persona, 'baited_rival'), 2100);
      }
    } else if (lastStampType === 'bluff_failed' && lastStampSeat !== undefined && lastStampSeat !== null) {
      if (lastStampSeat !== view.viewerSeat) {
        const persona = view.seats[lastStampSeat]?.botPersona ?? 'bluffer';
        showReactionForSeat(lastStampSeat, banter.pick(persona, 'bluff_failed'), 2000);
      }
    } else if (lastStampType === 'false_lock' && lastStampSeat !== undefined && lastStampSeat !== null) {
      const reactor = opponentSeats.find((idx) => idx !== lastStampSeat);
      if (reactor !== undefined) {
        const persona = view.seats[reactor]?.botPersona ?? 'cautious';
        showReactionForSeat(reactor, banter.pick(persona, 'false_lock'), 1950);
      }
    } else if (lastStampType === 'lock_called' && lastStampSeat !== undefined && lastStampSeat !== null) {
      if (lastStampSeat !== view.viewerSeat) {
        const persona = view.seats[lastStampSeat]?.botPersona ?? 'speedy';
        showReactionForSeat(lastStampSeat, banter.pick(persona, 'lock_called'), 2200);
      }
      const surprised = opponentSeats.find((idx) => idx !== lastStampSeat);
      if (surprised !== undefined) {
        const persona = view.seats[surprised]?.botPersona ?? 'cautious';
        showReactionForSeat(surprised, banter.pick(persona, 'passing'), 2100);
      }
    } else if (lastStampType === 'table_shake') {
      const speaker = opponentSeats[passCountRef.current % opponentSeats.length];
      if (speaker !== undefined) {
        const persona = view.seats[speaker]?.botPersona ?? 'speedy';
        showReactionForSeat(speaker, banter.pick(persona, 'table_shake'), 1950);
      }
    }

    return () => {
      if (shakeTimer) clearTimeout(shakeTimer);
      if (freezeTimer) clearTimeout(freezeTimer);
      if (flashTimer) clearTimeout(flashTimer);
      clearTimeout(rippleTimer);
    };
  }, [lastStampId, lastStampType, lastStampSeat, lastStampBySeat, view.seats, view.viewerSeat]);

  // Occasional lively opponent bubble during passing rhythm
  const lastPassId = view.lastPassAnimation?.id;
  const lastPassFromSeat = view.lastPassAnimation?.passes[0]?.fromSeat;
  useEffect(() => {
    if (!lastPassId || view.phase !== 'playing') return;
    passCountRef.current += 1;
    if (
      passCountRef.current % 5 === 0 &&
      lastPassFromSeat !== undefined &&
      lastPassFromSeat !== view.viewerSeat
    ) {
      const persona = view.seats[lastPassFromSeat]?.botPersona ?? 'speedy';
      const line = banterRef.current.pick(persona, 'passing');
      showReactionForSeat(lastPassFromSeat, line, 1800);
    }
  }, [lastPassId, lastPassFromSeat, view.phase, view.seats, view.viewerSeat]);

  // Relative seating: viewer sits at bottom (6 o'clock), clockwise: Left -> Top -> Right
  const mySeatIdx = view.viewerSeat;
  const leftSeatIdx = ((mySeatIdx + 1) % 4) as SeatIndex;
  const topSeatIdx = ((mySeatIdx + 2) % 4) as SeatIndex;
  const rightSeatIdx = ((mySeatIdx + 3) % 4) as SeatIndex;

  const mySeat = view.seats[mySeatIdx];
  const myHand = mySeat.hand ?? [];
  const itemCounts = useMemo(() => getItemCounts(myHand), [myHand]);
  const displayHand = useMemo(() => {
    if (!autoSort) return myHand;
    return [...myHand].sort((a, b) => {
      const countDiff = (itemCounts.get(b.itemId) ?? 0) - (itemCounts.get(a.itemId) ?? 0);
      if (countDiff !== 0) return countDiff;
      const labelDiff = a.label.localeCompare(b.label);
      if (labelDiff !== 0) return labelDiff;
      return a.id.localeCompare(b.id);
    });
  }, [autoSort, itemCounts, myHand]);
  const myMaxMatch = Math.max(0, ...Array.from(itemCounts.values()));
  const readyToLock = hasFourOfAKind(myHand) !== null;

  const isClassic = view.passingMode === 'classic';
  const isMyTurn = isClassic && view.activeTurnSeat === mySeatIdx && view.phase === 'playing';
  const canInteractChits =
    view.phase === 'playing' && (isClassic ? isMyTurn : true);

  // Apply online server-client clock offset so Rush stopwatches & cooldowns stay synced
  const syncedNowMs = nowMs + clockOffsetMs;

  // Rush stopwatch math
  const rushRemainingMs = Math.max(0, view.rushBeatEndsAt - syncedNowMs);
  const rushProgress = Math.min(1, rushRemainingMs / RUSH_BEAT_DURATION_MS);
  const rushSecondsText = (rushRemainingMs / 1000).toFixed(1);

  // 1.5s input stun after FALSE LOCK or BAITED (never blocks a valid 4-of-a-kind LOCK!)
  const lockStunLeftMs = Math.max(0, (mySeat.lockStunUntil ?? 0) - syncedNowMs);
  const isLockStunned =
    view.phase === 'playing' && !readyToLock && lockStunLeftMs > 0;

  // Fake lock cooldown math (mirrors engine stun + active-bluff guards)
  const fakeCooldownLeftMs = Math.max(0, mySeat.fakeLockCooldownUntil - syncedNowMs);
  const fakeCooldownFrac = Math.min(1, fakeCooldownLeftMs / FAKE_LOCK_COOLDOWN_MS);
  const hasLiveBluff =
    view.activeBluff !== null && syncedNowMs < view.activeBluff.expiresAt;
  const canUseFakeLock =
    view.phase === 'playing' &&
    mySeat.fakeLockUsesLeft > 0 &&
    fakeCooldownLeftMs === 0 &&
    lockStunLeftMs === 0 &&
    !hasLiveBluff;

  // Mode-aware Table Shake countdown
  const shakeThreshold = getTableShakeThreshold(view.passingMode);
  const shakesRemaining = Math.max(1, shakeThreshold - view.rotationsWithoutProgress);

  // Teacher's Coming! freeze banner active check
  const teacherFreezeLeftMs = Math.max(0, (view.teacherFreezeUntil ?? 0) - syncedNowMs);
  const isTeacherFreezeActive = view.phase === 'playing' && teacherFreezeLeftMs > 0;

  // Stamp visibility (show recent stamps for 1.8s)
  const activeStamp =
    view.lastStamp && syncedNowMs - view.lastStamp.createdAt < 1850
      ? view.lastStamp
      : null;

  const showMyStamp =
    activeStamp !== null &&
    activeStamp.seatIndex === mySeatIdx &&
    (activeStamp.type === 'false_lock' ||
      activeStamp.type === 'baited' ||
      activeStamp.type === 'bluff_failed' ||
      activeStamp.type === 'teacher_caught');

  const showMyBluffBonusStamp =
    activeStamp !== null &&
    activeStamp.type === 'baited' &&
    activeStamp.bySeatIndex === mySeatIdx;

  const showBluffLunge =
    activeStamp !== null &&
    activeStamp.type === 'bluff_lunge' &&
    syncedNowMs - activeStamp.createdAt < 380;

  const showTableShakeStamp =
    activeStamp !== null && activeStamp.type === 'table_shake';

  const showPassPop =
    view.lastPassAnimation !== null &&
    syncedNowMs - view.lastPassAnimation.createdAt < 420;

  const passingFromSeats = useMemo(() => {
    const set = new Set<SeatIndex>();
    if (showPassPop && view.lastPassAnimation) {
      for (const p of view.lastPassAnimation.passes) {
        set.add(p.fromSeat);
      }
    }
    return set;
  }, [showPassPop, view.lastPassAnimation]);

  // Pile-On Slap state for viewer
  const isSlapOpen = view.phase === 'slap_open';
  const iAlreadySlapped = isSlapOpen && mySeat.slapTimeMs !== null;
  const pileOnRemainingMs = isSlapOpen
    ? Math.max(0, (view.pileOnEndsAt ?? 0) - syncedNowMs)
    : 0;
  const pileOnProgress = isSlapOpen
    ? Math.min(1, pileOnRemainingMs / PILE_ON_WINDOW_MS)
    : 0;

  const mySlapOrdinal = useMemo(() => {
    if (!isSlapOpen || mySeat.slapTimeMs === null) return null;
    const slappedOrdered = [...view.seats]
      .filter((s) => s.slapTimeMs !== null)
      .sort((a, b) => (a.slapTimeMs ?? 9999) - (b.slapTimeMs ?? 9999));
    const idx = slappedOrdered.findIndex((s) => s.seatIndex === mySeatIdx);
    if (idx === 0) return '1ST!';
    if (idx === 1) return '2ND!';
    if (idx === 2) return '3RD!';
    return '4TH!';
  }, [isSlapOpen, mySeat.slapTimeMs, mySeatIdx, view.seats]);

  // Solo live elapsed time & PB live split
  const soloLiveTotalMs =
    view.mode === 'solo'
      ? view.soloTotalMs +
        (view.phase === 'playing' ? Math.max(0, syncedNowMs - view.roundStartedAt) : 0)
      : 0;
  const soloPbSplit = useMemo(
    () => computeSoloPbSplit(view, soloBests, soloLiveTotalMs),
    [view, soloBests, soloLiveTotalMs]
  );

  // 15-Second Playable Guided Round 1 Hint Text
  const guidedHintText = useMemo(() => {
    if (tutorialDone || view.currentRound !== 1 || view.phase !== 'playing') {
      return null;
    }
    if (myMaxMatch >= 3 || passCountRef.current >= 2) {
      return 'Collect 4 matching chits and slap LOCK! first—or bait bots with FAKE LOCK!';
    }
    if (!hasPassedThisMatch && canInteractChits) {
      return 'Swipe up or tap any spare card to pass';
    }
    return null;
  }, [tutorialDone, view.currentRound, view.phase, myMaxMatch, hasPassedThisMatch, canInteractChits]);

  const isRushUrgent =
    !isClassic &&
    view.phase === 'playing' &&
    !paused &&
    rushRemainingMs > 0 &&
    rushRemainingMs <= 700;

  const isRevealModalOpen = view.phase === 'round_end' || view.phase === 'match_end';

  // Store latest keyboard handler dependencies in a ref so the window listener mounts ONCE (zero re-bind churn)
  const keyStateRef = useRef({
    canInteractChits,
    displayHand,
    isRevealModalOpen,
    mode: view.mode,
    onPauseOrExit,
    onPressFakeLock: handlePressFakeLockWithFeedback,
    onPressLockOrSlap: handlePressLockOrSlapWithFeedback,
    onSelectChit: handleSelectChitWithHint,
    onToggleMute,
  });
  keyStateRef.current = {
    canInteractChits,
    displayHand,
    isRevealModalOpen,
    mode: view.mode,
    onPauseOrExit,
    onPressFakeLock: handlePressFakeLockWithFeedback,
    onPressLockOrSlap: handlePressLockOrSlapWithFeedback,
    onSelectChit: handleSelectChitWithHint,
    onToggleMute,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const cur = keyStateRef.current;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        cur.onToggleMute();
        return;
      }
      if (cur.isRevealModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        cur.onPressLockOrSlap();
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        if (cur.mode !== 'solo') {
          e.preventDefault();
          cur.onPressFakeLock();
        }
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (cur.mode !== 'online') {
          e.preventDefault();
          cur.onPauseOrExit();
        }
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 5 && cur.canInteractChits) {
        const target = cur.displayHand[num - 1];
        if (target) {
          e.preventDefault();
          cur.onSelectChit(target.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sortedScoreboard = [...view.seats].sort((a, b) => b.score - a.score);

  const lockButtonElement = (
    <button
      key="lock-btn"
      type="button"
      data-testid="lock-button"
      onClick={handlePressLockOrSlapWithFeedback}
      disabled={
        iAlreadySlapped ||
        isLockStunned ||
        (view.phase !== 'playing' && view.phase !== 'slap_open')
      }
      aria-label={
        isSlapOpen
          ? iAlreadySlapped
            ? `Slapped in ${mySeat.slapTimeMs} milliseconds`
            : 'SLAP! (THAP!)'
          : isLockStunned
            ? `Stunned for ${(lockStunLeftMs / 1000).toFixed(1)} seconds`
            : 'LOCK! Smash when holding 4 matching chits'
      }
      className={`flex-1 min-h-[50px] sm:min-h-[56px] px-3 sm:px-5 py-2 flex items-center justify-center gap-2 select-none disabled:opacity-75 ${
        isSlapOpen
          ? 'crimson-stamp-btn lock-ready-pulse bg-red-600 ring-3 ring-amber-300'
          : isLockStunned
            ? 'rounded-xl border-[2.5px] border-red-700 bg-red-50/95 text-red-800 shadow-[3px_3px_0_#991B1B]'
            : readyToLock && view.phase === 'playing'
              ? 'crimson-stamp-btn lock-ready-pulse ring-3 ring-amber-300'
              : 'crimson-stamp-btn'
      }`}
    >
      <span className="font-display tracking-wider text-lg sm:text-2xl leading-none">
        {isSlapOpen
          ? iAlreadySlapped
            ? mySlapOrdinal ?? 'SLAPPED!'
            : 'SLAP! (THAP!)'
          : isLockStunned
            ? 'STUNNED'
            : 'LOCK!'}
      </span>
      <span
        data-testid={isSlapOpen && iAlreadySlapped ? 'pile-on-rank-badge' : undefined}
        className={`font-mono text-[10px] sm:text-xs font-bold leading-none px-1.5 py-0.5 rounded-full ${
          isLockStunned
            ? 'bg-red-100 text-red-800'
            : 'bg-black/20 text-amber-100'
        } ${!isSlapOpen && !isLockStunned && !readyToLock ? 'hidden sm:inline-block' : ''}`}
      >
        {isSlapOpen
          ? iAlreadySlapped
            ? mySeat.slapTimeMs === 0
              ? 'Winner!'
              : `+${mySeat.slapTimeMs}ms`
            : 'PILE ON!'
          : isLockStunned
            ? `${(lockStunLeftMs / 1000).toFixed(1)}s`
            : readyToLock
              ? '4 MATCH!'
              : 'Space'}
      </span>
    </button>
  );

  const fakeLockButtonElement =
    view.mode !== 'solo' ? (
      <button
        key="fake-lock-btn"
        type="button"
        data-testid="fake-lock-button"
        onPointerDown={(e) => {
          fakeBtnPointerStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          // Intentional-tap guard: ignore accidental grazing drags (> 16px slop)
          if (fakeBtnPointerStartRef.current && (e.clientX !== 0 || e.clientY !== 0)) {
            const dx = e.clientX - fakeBtnPointerStartRef.current.x;
            const dy = e.clientY - fakeBtnPointerStartRef.current.y;
            fakeBtnPointerStartRef.current = null;
            if (Math.hypot(dx, dy) > INTENTIONAL_TAP_MAX_SLOP_PX) {
              return;
            }
          }
          handlePressFakeLockWithFeedback();
        }}
        disabled={!canUseFakeLock}
        className="amber-bluff-btn relative overflow-hidden px-3 sm:px-4 min-h-[50px] sm:min-h-[56px] flex flex-col items-center justify-center disabled:opacity-55 shrink-0 whitespace-nowrap"
      >
        {/* Live cooldown bar */}
        {fakeCooldownLeftMs > 0 && (
          <span
            className="absolute inset-y-0 left-0 bg-stone-900/15 pointer-events-none"
            style={{ width: `${fakeCooldownFrac * 100}%` }}
            aria-hidden="true"
          />
        )}
        <span className="relative z-10 font-display text-xs sm:text-sm leading-tight">
          FAKE LOCK!
        </span>
        <span className="relative z-10 font-mono text-[9.5px] sm:text-[10.5px] font-bold text-stone-700 leading-tight">
          {fakeCooldownLeftMs > 0
            ? `${(fakeCooldownLeftMs / 1000).toFixed(1)}s`
            : `Bluff ${mySeat.fakeLockUsesLeft}/2`}
        </span>
      </button>
    ) : null;

  return (
    <DeskBackdrop
      theme={deskTheme}
      reducedMotion={reducedMotion}
      rushUrgent={isRushUrgent}
      rippleEvent={rippleEvent}
      deskShake={shaking}
      className="md:p-4 lg:p-6"
    >
      {/* 0%-Volume Visual Screen-Edge Flash Cue (Crimson on LOCK!/Penalty, Amber on Bluff) */}
      {screenFlashTone && !reducedMotion && (
        <div
          data-testid="screen-edge-flash"
          data-flash-tone={screenFlashTone}
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 border-[6px] transition-opacity duration-200 ${
            screenFlashTone === 'crimson'
              ? 'border-red-600/80 shadow-[inset_0_0_32px_rgba(220,38,38,0.45)]'
              : 'border-amber-400/85 shadow-[inset_0_0_28px_rgba(245,158,11,0.4)]'
          }`}
        />
      )}

      {/* Open Two-Page Spiral Notebook Spread (Desktop >= 768px) / Single Vertical Sheet (Mobile < 768px) */}
      <div
        data-impact-freeze={impactFreeze ? 'true' : 'false'}
        className={`w-full max-w-[1280px] min-h-screen md:min-h-[760px] md:h-[min(860px,calc(100vh-2.5rem))] flex flex-col md:flex-row relative md:shadow-[0_18px_40px_rgba(12,10,8,0.58)] ${
          shaking && !reducedMotion ? 'animate-table-shake' : ''
        } ${impactFreeze && !reducedMotion ? 'scale-[1.008]' : ''}`}
      >
        {/* LEFT / MAIN ACTIVE GAME SHEET */}
        <main className="notebook-paper flex-1 flex flex-col justify-between md:border-[3px] md:border-stone-900 md:rounded-l-sm relative overflow-hidden">
          {/* Subtle Low-Contrast Notebook Margin Doodles */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
            <svg
              viewBox="0 0 80 60"
              className="desk-doodle desk-drift-b absolute top-[18%] right-[6%] w-14 h-10 opacity-[0.07]"
              fill="none"
              stroke="#1C1917"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 34 L72 10 L46 50 L36 35 L6 34 Z" />
              <path d="M72 10 L36 35" />
            </svg>
            <svg
              viewBox="0 0 64 64"
              className="desk-doodle desk-drift-c absolute top-[52%] left-[7%] w-10 h-10 opacity-[0.06]"
              fill="none"
              stroke="#1C1917"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M32 8 L38 24 L55 26 L42 37 L46 54 L32 45 L18 54 L22 37 L9 26 L26 24 Z" />
            </svg>
          </div>

          {/* Top Match HUD: 3 Crisp Curved Notebook Pills in One Clean Row */}
          <header
            data-testid="match-hud-bar"
            className="torn-header px-3 sm:px-5 pl-9 sm:pl-14 md:pr-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 z-20"
          >
            {/* Left Pill: Circular Back Button */}
            <button
              type="button"
              data-testid="match-back-button"
              tabIndex={-1}
              disabled={view.mode !== 'online' && isRevealModalOpen}
              onClick={(e) => {
                e.currentTarget.blur();
                onPauseOrExit();
              }}
              aria-label={view.mode === 'online' ? 'Leave Online Match' : 'Pause or Leave Match'}
              title={view.mode === 'online' ? 'Leave Match' : 'Pause / Back (P)'}
              className="pencil-btn rounded-full! w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center font-ui font-bold text-base sm:text-lg text-stone-900 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              ←
            </button>

            {/* Center Pill: Round Counter + Solo PB Live Split / Sudden Speed-Up / Reverse Bench Badges */}
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <div
                data-testid="match-round-pill"
                className="rounded-full border-2 border-stone-900 bg-[#FFFDF7] px-3 sm:px-4 py-1 sm:py-1.5 shadow-[2.5px_2.5px_0_#1C1917] inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-[11px] sm:text-xs text-stone-900 whitespace-nowrap"
              >
                <span aria-hidden="true">🏆</span>
                <span>
                  ROUND {view.currentRound}/{view.totalRounds}
                </span>
              </div>

              {soloPbSplit && (
                <span
                  data-testid="solo-pb-split-badge"
                  className={`rounded-full border-2 border-stone-900 px-2.5 py-0.5 font-mono font-bold text-[10px] sm:text-[11px] shadow-[2px_2px_0_#1C1917] whitespace-nowrap ${
                    soloPbSplit.ahead
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-rose-100 text-rose-900'
                  }`}
                >
                  {soloPbSplit.label}
                </span>
              )}

              {isSuddenSpeedUp && (
                <span
                  data-testid="sudden-speedup-badge"
                  className="rounded-full border-2 border-stone-900 bg-amber-300 px-2.5 py-0.5 font-mono font-bold text-[10px] sm:text-[11px] text-stone-950 shadow-[2px_2px_0_#1C1917] whitespace-nowrap"
                >
                  ⚡ Sudden Speed-Up!
                </span>
              )}

              {view.passDirection === -1 && (
                <span
                  data-testid="reverse-bench-badge"
                  className="rounded-full border-2 border-stone-900 bg-amber-100 px-2.5 py-0.5 font-mono font-bold text-[10px] sm:text-[11px] text-stone-900 shadow-[2px_2px_0_#1C1917] whitespace-nowrap"
                >
                  ↺ Reverse Bench
                </span>
              )}
            </div>

            {/* Right Pill: Live Round Stopwatch (with Prominent 2.0s Rush Countdown in Rush Mode) */}
            <div
              data-testid="match-timer-pill"
              aria-live="off"
              className={`rounded-full border-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 shadow-[2.5px_2.5px_0_#1C1917] inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-[11px] sm:text-xs whitespace-nowrap transition-colors ${
                isRushUrgent || isSuddenSpeedUp
                  ? 'bg-red-100 border-red-700 text-red-800'
                  : 'bg-[#FFFDF7] border-stone-900 text-stone-900'
              }`}
            >
              <span aria-hidden="true">{!isClassic ? '⚡' : '⏱'}</span>
              {!isClassic ? (
                <>
                  <span className="hidden sm:inline text-stone-500">
                    {formatRoundStopwatchMMSS(roundElapsedMs)} ·
                  </span>
                  <span
                    data-testid="rush-hud-countdown"
                    className={isRushUrgent ? 'text-red-700 font-extrabold' : 'text-stone-900'}
                  >
                    {rushSecondsText}s
                  </span>
                </>
              ) : (
                <span data-testid="round-stopwatch-value">
                  {formatRoundStopwatchMMSS(roundElapsedMs)}
                </span>
              )}
            </div>
          </header>

          {/* PLAYFIELD: Opponents + Center PASS CLOCKWISE Ring + Fanned Watercolor Hand + Bottom Action Row */}
          <div className="flex-1 flex flex-col justify-between px-2 sm:px-5 pl-8 sm:pl-14 md:pr-8 py-1.5 sm:py-2.5 relative">
            {/* Classroom House Rule: "Teacher's Coming!" 1.5s Freeze Overlay Banner */}
            {isTeacherFreezeActive && (
              <div
                data-testid="teacher-freeze-banner"
                className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-40 rounded-2xl border-[3px] border-red-800 bg-red-100/95 px-4 py-2 text-center shadow-[4px_4px_0_#1C1917]"
              >
                <div className="font-display text-base sm:text-xl text-red-800 tracking-wide">
                  🤫 SHHH! TEACHER! FREEZE!
                </div>
                <div className="font-mono text-[10.5px] font-bold text-stone-900">
                  Don&apos;t pass or tap for {(teacherFreezeLeftMs / 1000).toFixed(1)}s (-1 pt penalty)
                </div>
              </div>
            )}

            {/* TOP OPPONENT (and Mobile Side Opponents neatly arched above center) */}
            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <div className="flex justify-center">
                <PlayerSeatBadge
                  seat={view.seats[topSeatIdx]}
                  position="top"
                  isActiveTurn={view.activeTurnSeat === topSeatIdx && view.phase === 'playing'}
                  isClassicMode={isClassic}
                  isSlapOpen={isSlapOpen}
                  stamp={activeStamp}
                  reactionText={seatReactions[topSeatIdx] ?? null}
                  justPassed={passingFromSeats.has(topSeatIdx)}
                  passAnimKey={view.lastPassAnimation?.id ?? null}
                  reducedMotion={reducedMotion}
                />
              </div>

              {/* Mobile-only Left & Right Opponents row cleanly ABOVE center ring */}
              <div className="flex sm:hidden items-center justify-between w-full px-0.5 -mt-0.5">
                <PlayerSeatBadge
                  seat={view.seats[leftSeatIdx]}
                  position="left"
                  isActiveTurn={view.activeTurnSeat === leftSeatIdx && view.phase === 'playing'}
                  isClassicMode={isClassic}
                  isSlapOpen={isSlapOpen}
                  stamp={activeStamp}
                  reactionText={seatReactions[leftSeatIdx] ?? null}
                  justPassed={passingFromSeats.has(leftSeatIdx)}
                  passAnimKey={view.lastPassAnimation?.id ?? null}
                  reducedMotion={reducedMotion}
                />
                <PlayerSeatBadge
                  seat={view.seats[rightSeatIdx]}
                  position="right"
                  isActiveTurn={view.activeTurnSeat === rightSeatIdx && view.phase === 'playing'}
                  isClassicMode={isClassic}
                  isSlapOpen={isSlapOpen}
                  stamp={activeStamp}
                  reactionText={seatReactions[rightSeatIdx] ?? null}
                  justPassed={passingFromSeats.has(rightSeatIdx)}
                  passAnimKey={view.lastPassAnimation?.id ?? null}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            {/* MIDDLE ROW: Desktop Left Opponent — CENTER PASS CLOCKWISE RING / PILE-ON STAGE — Desktop Right Opponent */}
            <div className="flex items-center justify-between gap-2 sm:gap-3 my-0.5 sm:my-1.5 relative">
              {/* Desktop/Tablet Left Opponent */}
              <div className="hidden sm:block shrink-0">
                <PlayerSeatBadge
                  seat={view.seats[leftSeatIdx]}
                  position="left"
                  isActiveTurn={view.activeTurnSeat === leftSeatIdx && view.phase === 'playing'}
                  isClassicMode={isClassic}
                  isSlapOpen={isSlapOpen}
                  stamp={activeStamp}
                  reactionText={seatReactions[leftSeatIdx] ?? null}
                  justPassed={passingFromSeats.has(leftSeatIdx)}
                  passAnimKey={view.lastPassAnimation?.id ?? null}
                  reducedMotion={reducedMotion}
                />
              </div>

              {/* CENTER TABLE: Sketchy PASS CLOCKWISE Ring or Authentic Pile-On THAP! Stage */}
              <div className="flex-1 flex flex-col items-center justify-center relative py-0.5 min-w-0">
                {isSlapOpen ? (
                  <div
                    data-testid="pile-on-banner"
                    className="rounded-2xl border-[3px] border-red-700 bg-[#FFFDF7] px-3.5 py-2.5 shadow-[4px_4px_0_#1C1917] flex flex-col items-center text-center max-w-[300px] sm:max-w-[340px]"
                  >
                    <div className="font-display text-base sm:text-xl text-red-700 tracking-wide leading-tight">
                      {view.lockWinnerSeat === mySeatIdx
                        ? 'YOU LOCKED! — PILE ON!'
                        : `${view.seats[view.lockWinnerSeat ?? 0].name} LOCKED! — PILE ON!`}
                    </div>
                    <div className="font-mono text-[10px] sm:text-[11px] font-bold text-stone-700 mt-0.5">
                      {iAlreadySlapped
                        ? `You slapped ${mySlapOrdinal ?? ''} (+${mySeat.slapTimeMs ?? 0}ms)`
                        : 'SLAP NOW FOR 2ND / 3RD PLACE!'}
                    </div>

                    {/* Winner's 4 Matching Chits Slammed Face-Up in Center */}
                    {view.lockedWinnerChits && view.lockedWinnerChits.length > 0 && (
                      <div
                        data-testid="pile-on-winner-cards"
                        className="mt-2 flex items-center justify-center -space-x-2"
                      >
                        {view.lockedWinnerChits.map((chit, idx) => (
                          <div
                            key={chit.id}
                            style={{ transform: `rotate(${(idx - 1.5) * 5}deg)` }}
                            className="chit-paper chit-dog-ear w-11 h-14 sm:w-13 sm:h-16 rounded-lg border-2 border-stone-900 p-1 flex flex-col items-center justify-between shadow-xs"
                          >
                            <CardArtworkVisual
                              item={chit}
                              deskTheme={deskTheme}
                              sizeClass="w-7 h-7 sm:w-8 sm:h-8"
                              fallbackSizeClass="w-7 h-7 sm:w-8 sm:h-8"
                            />
                            <span className="font-hand font-bold text-[8.5px] text-stone-900 truncate w-full">
                              {chit.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Pile-On Countdown Bar */}
                    <div className="mt-2 w-full h-1.5 rounded-full bg-stone-200 border border-stone-900 overflow-hidden">
                      <div
                        className="h-full bg-red-600 transition-all duration-75"
                        style={{ width: `${pileOnProgress * 100}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="clockwise-pass-ring"
                    className="relative flex items-center justify-center w-[144px] h-[144px] sm:w-[184px] sm:h-[184px]"
                  >
                    <ClockwisePassRingSvg
                      active={isMyTurn || !isClassic}
                      urgent={isSlapOpen || isRushUrgent}
                      className={`w-full h-full pointer-events-none ${
                        view.passDirection === -1 ? '-scale-x-100' : ''
                      }`}
                    />

                    {/* Tiny Folded Paper Chit Gliding Along the Center Ring */}
                    {showPassPop && !reducedMotion && (
                      <div
                        key={view.lastPassAnimation?.id}
                        style={
                          {
                            '--orbit-start': `${
                              (((view.lastPassAnimation?.passes[0]?.fromSeat ?? 0) - mySeatIdx + 4) % 4) * 90 +
                              155
                            }deg`,
                          } as React.CSSProperties
                        }
                        className="clockwise-orbit-chit pointer-events-none absolute left-1/2 top-1/2 -ml-3 -mt-3.5 z-20"
                        aria-hidden="true"
                      >
                        <div className="chit-back w-6 h-7 rounded-[4px] shadow-sm" />
                      </div>
                    )}

                    {/* Center Readout Inside the PASS CLOCKWISE Ring */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center z-10">
                      {!isClassic && view.phase === 'playing' ? (
                        <>
                          <StopwatchSvg
                            progress={rushProgress}
                            secondsText={rushSecondsText}
                            urgent={rushRemainingMs < 700}
                          />
                          {view.rotationsWithoutProgress >= 2 && (
                            <div className="font-mono text-[9.5px] text-blue-700 font-bold mt-1 leading-tight">
                              Shake in {shakesRemaining}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="inline-flex items-center justify-center gap-1 font-ui font-bold text-[11px] sm:text-xs text-stone-900 leading-tight">
                            <ClockwiseArrowSvg active={isMyTurn} className="w-4 h-4 shrink-0" />
                            <span>
                              {isMyTurn
                                ? 'Your Turn'
                                : `${view.seats[view.activeTurnSeat].name}'s Turn`}
                            </span>
                          </div>
                          <div className="font-hand text-[10.5px] sm:text-xs text-stone-600 leading-tight">
                            {isMyTurn ? 'Tap or swipe ↑' : 'Passing chit...'}
                          </div>
                          {view.rotationsWithoutProgress > 0 && (
                            <div className="font-mono text-[9.5px] text-blue-700 font-bold leading-tight">
                              Shake in {shakesRemaining}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Decoy Hand-Lunge Animation on FAKE LOCK! */}
                {showBluffLunge && (
                  <div
                    key={activeStamp?.id}
                    className={`${reducedMotion ? '' : 'animate-bluff-lunge'} pointer-events-none absolute inset-0 flex items-center justify-center z-40`}
                    aria-hidden="true"
                  >
                    <div className="rounded-xl bg-amber-200/95 border-2 border-stone-900 px-3 py-1.5 font-marker text-sm text-stone-900 shadow-md -rotate-6">
                      ✋ WHOA! {activeStamp?.text}
                    </div>
                  </div>
                )}

                {/* Blue-Ink TABLE SHAKE! Stamp */}
                {showTableShakeStamp && (
                  <div
                    key={activeStamp?.id}
                    className={`${reducedMotion ? '' : 'animate-stamp'} pointer-events-none absolute inset-0 flex items-center justify-center z-40`}
                  >
                    <div className="rounded-xl border-[4px] border-blue-700 bg-blue-50/95 px-4 py-2 text-blue-800 font-marker text-xl sm:text-2xl flex items-center gap-2 shadow-md">
                      <TableShakeBadgeSvg className="w-8 h-8" />
                      <span>TABLE SHAKE!</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop/Tablet Right Opponent */}
              <div className="hidden sm:block shrink-0">
                <PlayerSeatBadge
                  seat={view.seats[rightSeatIdx]}
                  position="right"
                  isActiveTurn={view.activeTurnSeat === rightSeatIdx && view.phase === 'playing'}
                  isClassicMode={isClassic}
                  isSlapOpen={isSlapOpen}
                  stamp={activeStamp}
                  reactionText={seatReactions[rightSeatIdx] ?? null}
                  justPassed={passingFromSeats.has(rightSeatIdx)}
                  passAnimKey={view.lastPassAnimation?.id ?? null}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            {/* PLAYER BOTTOM HAND ZONE + ERGONOMIC ACTION ROW DIRECTLY BENEATH CARDS */}
            <div className="relative pt-1 pb-2 -ml-5 sm:ml-0 px-2 sm:px-0">
              {/* Pencil Tooltip for Pass-Back Guard or Action Rejection */}
              {tooltipMsg && (
                <div
                  role="status"
                  className="mb-1.5 mx-auto max-w-md sticky-note rounded-xl px-3 py-1 text-center font-hand text-xs sm:text-sm font-semibold text-stone-900"
                >
                  ✎ {tooltipMsg}
                </div>
              )}

              {/* 15-Second Playable Guided Round 1 Floating Non-Blocking Coach Banner */}
              {guidedHintText && (
                <div
                  data-testid="guided-round-hint"
                  className="mb-1.5 mx-auto max-w-md rounded-xl border-2 border-stone-900 bg-amber-100/95 px-3 py-1.5 shadow-[2px_2px_0_#1C1917] flex items-center justify-between gap-2"
                >
                  <span className="font-hand font-bold text-xs sm:text-[13px] text-stone-900 leading-snug">
                    💡 {guidedHintText}
                  </span>
                  <button
                    type="button"
                    data-testid="guided-round-dismiss"
                    onClick={handleDismissTutorial}
                    className="rounded-lg bg-stone-900 text-amber-100 font-mono font-bold text-[10px] px-2 py-1 shrink-0 hover:bg-stone-800"
                  >
                    Got it
                  </button>
                </div>
              )}

              {/* Viewer's Own Comic Speech Bubble Reaction Above Hand */}
              {seatReactions[mySeatIdx] && (
                <div
                  key={seatReactions[mySeatIdx]}
                  data-testid="player-reaction-bubble"
                  className={`${reducedMotion ? '' : 'doodle-bubble-pop'} pointer-events-none absolute -top-9 right-4 sm:right-8 z-40`}
                >
                  <div className="relative rounded-full bg-[#FFFDF7] border-2 border-stone-900 px-3 py-1 font-hand font-bold text-sm sm:text-base text-stone-900 shadow-[2px_2px_0_#1C1917] whitespace-nowrap">
                    {seatReactions[mySeatIdx]}
                    <span
                      className="absolute -bottom-[6px] right-4 w-2.5 h-2.5 bg-[#FFFDF7] border-r-2 border-b-2 border-stone-900 rotate-45"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              )}

              {/* Viewer's Own Angled Red-Ink Rubber Stamp with RoughNotation Cross-Out */}
              {showMyStamp && activeStamp && (
                <div
                  key={activeStamp.id}
                  data-testid="penalty-stamp"
                  className={`${reducedMotion ? '' : 'animate-stamp'} pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-40`}
                >
                  <div className="rounded-xl border-[4px] border-red-600 bg-red-50/95 px-4 py-1 text-red-700 font-display text-lg sm:text-2xl shadow-md whitespace-nowrap">
                    <RoughHighlight
                      type="crossed-off"
                      color="rgba(185, 28, 28, 0.55)"
                      strokeWidth={2.5}
                      reducedMotion={reducedMotion}
                    >
                      {activeStamp.text}
                    </RoughHighlight>
                  </div>
                </div>
              )}

              {/* Viewer's Own Angled Green-Ink Stamp (+1 BLUFF BONUS!) */}
              {showMyBluffBonusStamp && activeStamp && (
                <div
                  key={`${activeStamp.id}-bluff-bonus`}
                  className={`${reducedMotion ? '' : 'animate-stamp'} pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-40`}
                >
                  <div className="rounded-xl border-[4px] border-emerald-700 bg-emerald-50/95 px-4 py-1 text-emerald-800 font-display text-lg sm:text-2xl shadow-md whitespace-nowrap">
                    +1 BLUFF BONUS!
                  </div>
                </div>
              )}

              {/* Player Identity Bar & Auto-Sort */}
              <div className="flex items-center justify-between gap-2 mb-1 px-1 max-w-[540px] mx-auto">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarSketchSvg avatarKey={mySeat.avatarKey} className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
                  <div className="flex items-baseline gap-1.5 min-w-0 whitespace-nowrap overflow-hidden">
                    <span className="font-hand font-bold text-sm sm:text-base text-stone-900 truncate">
                      {mySeat.name.toLowerCase() === 'you' ? 'You' : `${mySeat.name} (You)`}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-stone-600 shrink-0 tabular-nums">
                      · <strong className="text-stone-900 font-bold">{mySeat.score}</strong> pts · {myMaxMatch}/4
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="auto-sort-toggle"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleToggleAutoSort();
                    }}
                    aria-pressed={autoSort}
                    className={`rounded-xl font-ui tracking-tight px-2 py-1 text-[11px] sm:text-xs font-bold border-2 border-stone-900 min-h-[30px] whitespace-nowrap transition-colors ${
                      autoSort
                        ? 'bg-stone-900 text-amber-50'
                        : 'bg-white/90 text-stone-800 hover:bg-amber-50'
                    }`}
                  >
                    Sort: <span className="font-mono">{autoSort ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>

              {/* Fanned Folded Dog-Eared Watercolor Chits (Stable Slots + NEW Slide-In Badge) */}
              <div
                data-testid="player-hand"
                className="flex items-end justify-center gap-1 sm:gap-2.5 pb-3.5 sm:pb-4 min-h-[120px] sm:min-h-[150px]"
              >
                {displayHand.map((chit, idx) => {
                  const guard = canPassChit(myHand, chit.id, mySeat.lastReceivedItemId);
                  const isQueued = !isClassic && mySeat.queuedChitId === chit.id;
                  const count = itemCounts.get(chit.itemId) ?? 1;
                  const isNewlyArrived =
                    mySeat.lastReceivedChitId === chit.id &&
                    mySeat.lastReceivedAt !== null &&
                    mySeat.lastReceivedAt !== undefined &&
                    syncedNowMs - mySeat.lastReceivedAt < 2800;
                  const isJustReceived =
                    isNewlyArrived || mySeat.lastReceivedChitId === chit.id;

                  return (
                    <ChitCard
                      key={chit.id}
                      chit={chit}
                      index={idx}
                      total={displayHand.length}
                      matchCount={count}
                      isBlocked={!guard.allowed}
                      isQueued={isQueued}
                      isInteractive={canInteractChits}
                      isMatchingGroup={count >= 2}
                      isJustReceived={isJustReceived}
                      isNewlyArrived={isNewlyArrived}
                      deskTheme={deskTheme}
                      reducedMotion={reducedMotion}
                      onSelect={handleSelectChitWithHint}
                    />
                  );
                })}
              </div>

              {/* ERGONOMIC BOTTOM ACTION BAR:
                  Default Right-Thumb Mode: [FAKE LOCK! (Left)] --20px dead-zone-- [LOCK! (Right)] [😊]
                  Left-Hand Mode: [LOCK! (Left)] --20px dead-zone-- [FAKE LOCK! (Right)] [😊] */}
              <div
                data-testid="match-action-bar"
                data-layout={leftHandMode ? 'left-hand' : 'right-hand'}
                className="relative flex items-center gap-5 mt-1.5 max-w-[540px] mx-auto"
              >
                {leftHandMode ? (
                  <>
                    {lockButtonElement}
                    {fakeLockButtonElement}
                  </>
                ) : (
                  <>
                    {fakeLockButtonElement}
                    {lockButtonElement}
                  </>
                )}

                {/* Circular Doodle Reaction Button (😊) with 5-Emoji Quick Picker */}
                <div className="relative shrink-0 -ml-2">
                  <button
                    type="button"
                    data-testid="reaction-toggle-btn"
                    onClick={() => {
                      soundEngine.playUiPaperTick();
                      setReactionPickerOpen((open) => !open);
                    }}
                    aria-expanded={reactionPickerOpen}
                    aria-label="Open emoji reaction picker"
                    title="Send reaction"
                    className="pencil-btn rounded-full! w-12 h-12 sm:w-[54px] sm:h-[54px] flex items-center justify-center text-xl sm:text-2xl"
                  >
                    😊
                  </button>

                  {reactionPickerOpen && (
                    <div
                      data-testid="reaction-picker-popover"
                      role="menu"
                      aria-label="Quick emoji reactions"
                      className="absolute bottom-[calc(100%+10px)] right-0 z-50 rounded-full bg-[#FFFDF7] border-2 border-stone-900 shadow-[4px_4px_0_#1C1917] px-2 py-1.5 flex items-center gap-1 whitespace-nowrap"
                    >
                      {(['👀', '😂', '🔥', '🤫', '👏'] as const).map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          role="menuitem"
                          aria-label={`React with ${emoji}`}
                          onClick={() => {
                            soundEngine.playUiPaperTick();
                            showReactionForSeat(mySeatIdx, emoji, 2800);
                            setReactionPickerOpen(false);
                          }}
                          className="rounded-full w-9 h-9 bg-amber-50 hover:bg-amber-200 border border-stone-900/35 flex items-center justify-center text-lg transition-transform hover:scale-110 active:scale-95"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* SPIRAL NOTEBOOK METAL WIRE RINGS (Tablet & Desktop >= 768px) */}
        <SpiralRingsColumn />

        {/* RIGHT NOTEBOOK SHEET: Pinned Sticky Notes for Scoreboard, Reaction Log, & Topic Guide (Desktop >= 768px) */}
        <aside className="hidden md:flex md:w-[320px] lg:w-[350px] shrink-0 notebook-paper-right border-[3px] border-l-0 border-stone-900 rounded-r-sm p-5 pl-7 flex-col justify-between gap-4 relative overflow-y-auto">
          <div className="space-y-4">
            {/* Sticky Note 1: Live Scoreboard / Solo Speed-Run Timer */}
            <section className="sticky-note relative p-3.5">
              <MaskingTapeSvg className="w-16 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2" />
              <div className="flex items-center justify-between border-b border-stone-800/25 pb-1.5">
                <h2 className="font-ui font-bold uppercase tracking-tight text-base text-stone-900">
                  {view.mode === 'solo' ? 'Speed-Run Clock' : 'Scoreboard'}
                </h2>
                <span className="font-mono text-xs font-semibold text-stone-700">
                  Rd {view.currentRound}/{view.totalRounds}
                </span>
              </div>

              {view.mode === 'solo' ? (
                <div className="mt-2.5 space-y-2 text-sm">
                  <div className="flex items-baseline justify-between">
                    <span className="font-ui text-stone-700">Live Run Time</span>
                    <span className="font-mono font-bold text-xl text-blue-800">
                      {formatDurationMs(soloLiveTotalMs)}
                    </span>
                  </div>
                  {soloPbSplit && (
                    <div
                      className={`rounded-lg px-2 py-1 font-mono font-bold text-xs text-center border ${
                        soloPbSplit.ahead
                          ? 'bg-emerald-100 border-emerald-800 text-emerald-900'
                          : 'bg-rose-100 border-rose-800 text-rose-900'
                      }`}
                    >
                      {soloPbSplit.label}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-stone-700">
                    <span className="font-ui">False Locks</span>
                    <strong className={`font-mono font-bold ${view.soloFalseLocks === 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {view.soloFalseLocks}
                    </strong>
                  </div>
                  <div className="pt-1.5 border-t border-stone-800/20 text-xs text-stone-600 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-ui">Best Clean 5-Rd</span>
                      <strong className="font-mono">{formatDurationMs(soloBests.bestTotalMs)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-ui">Fastest Round</span>
                      <strong className="font-mono">{formatDurationMs(soloBests.fastestRoundMs)}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {sortedScoreboard.map((seat, idx) => {
                    const isMe = seat.seatIndex === mySeatIdx;
                    return (
                      <li
                        key={seat.seatIndex}
                        className={`flex items-center justify-between rounded-lg px-1.5 py-1 ${
                          isMe ? 'bg-amber-200/75 font-bold' : ''
                        }`}
                      >
                        <span className="truncate font-hand font-semibold">
                          <span className="font-mono text-xs mr-1">{idx + 1}.</span>
                          {seat.name}
                          {isMe && seat.name.toLowerCase() !== 'you' ? ' (You)' : ''}
                        </span>
                        <span className="font-mono font-bold text-sm text-stone-900">
                          {seat.score}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Sticky Note 2: Reaction & Desk Log */}
            <section className="sticky-note-blue relative p-3.5">
              <PaperClipSvg className="w-5 h-8 absolute -top-3 right-3 pointer-events-none" />
              <h2 className="font-ui font-bold uppercase tracking-tight text-base text-stone-900 border-b border-stone-800/20 pb-1">
                Desk Log
              </h2>
              <ul className="mt-2 space-y-1.5 max-h-[190px] overflow-y-auto pr-1 font-hand text-xs sm:text-[13px] leading-snug">
                {view.log.length === 0 ? (
                  <li className="text-stone-600">Chits dealt. Start passing!</li>
                ) : (
                  view.log.slice(0, 8).map((entry) => (
                    <li
                      key={entry.id}
                      className={
                        entry.tone === 'alert'
                          ? 'text-red-800 font-bold'
                          : entry.tone === 'blue'
                            ? 'text-blue-800 font-bold'
                            : entry.tone === 'win'
                              ? 'text-emerald-800 font-bold'
                              : 'text-stone-800'
                      }
                    >
                      • {entry.text}
                    </li>
                  ))
                )}
              </ul>
            </section>

            {/* Sticky Note 3: Current Topic Chits Legend */}
            <section className="sticky-note-pink relative p-3.5">
              <div className="flex items-center justify-between border-b border-stone-800/20 pb-1">
                <h2 className="font-ui font-bold uppercase tracking-tight text-sm text-stone-900 truncate">
                  {view.topic.title} <span className="font-mono">(4×4)</span>
                </h2>
                {view.roomCode && (
                  <span className="font-mono text-xs font-semibold text-stone-700">
                    Room {view.roomCode}
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {view.topic.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl flex items-center gap-1.5 bg-white/75 border border-stone-800/40 px-2 py-1"
                  >
                    <CardArtworkVisual
                      item={item}
                      deskTheme={deskTheme}
                      sizeClass="w-6 h-6 shrink-0"
                      fallbackSizeClass="w-6 h-6 shrink-0"
                    />
                    <span className="font-hand text-xs font-semibold text-stone-900 truncate">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Bottom Controls Note + Quick Audio/Rules + Theme / Motion Switcher */}
          <div className="pt-2 border-t border-blue-200/80 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenHowToPlay();
                }}
                className="pencil-btn font-ui font-bold text-xs px-2.5 h-8 text-stone-900 whitespace-nowrap"
              >
                ? Rules
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="music-toggle-button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMusic();
                  }}
                  aria-pressed={musicEnabled}
                  aria-label={musicEnabled ? 'Turn background music off' : 'Turn background music on'}
                  title={musicEnabled ? 'Music: On' : 'Music: Off'}
                  className="pencil-btn w-8 h-8 flex items-center justify-center"
                >
                  <PencilMusicNoteSvg enabled={musicEnabled && !muted} className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                  title={muted ? 'Master/SFX: Muted' : 'Master/SFX: On'}
                  className="pencil-btn w-8 h-8 flex items-center justify-center"
                >
                  <PencilSpeakerSvg muted={muted} className="w-4 h-4" />
                </button>
              </div>
            </div>
            <DeskThemeControls
              theme={deskTheme}
              onSelectTheme={onSelectDeskTheme}
              reducedMotion={reducedMotion}
              onToggleReducedMotion={onToggleReducedMotion}
              playerLevel={playerLevel}
              compact
            />
            <div className="font-mono text-[11px] font-medium text-stone-600 flex items-center justify-between gap-2">
              <span>Keys: 1–4 Pass · Space LOCK! · F Bluff</span>
              {view.mode === 'online' && typeof pingMs === 'number' && pingMs > 0 && (
                <span className="font-bold">{pingMs}ms</span>
              )}
            </div>
          </div>
        </aside>
      </div>
    </DeskBackdrop>
  );
}
