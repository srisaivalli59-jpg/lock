import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  BAIT_WINDOW_MS,
  PILE_ON_WINDOW_MS,
  SUDDEN_SPEEDUP_THRESHOLD_MS,
  chooseBotChitToPass,
  createMatchState,
  finalizeRoundFromSlaps,
  getBotPassDelayMs,
  getBotReactionDelayMs,
  getMaxMatchCount,
  hasFourOfAKind,
  passChitClassic,
  pressLockButton,
  queueChitRush,
  recordSlap,
  resolveExpiredBluff,
  resolveSimultaneousRushBeat,
  sanitizeStateForSeat,
  shouldBotFallForBluff,
  shouldBotTriggerBluff,
  startNewRound,
  triggerFakeLock,
  triggerTeacherFreeze,
} from '../game/engine';
import { saveSoloRunResult } from '../game/soloStorage';
import type {
  AuthoritativeMatchState,
  ClientGameView,
  Difficulty,
  GameMode,
  HouseRulesState,
  PassingMode,
  PlayerSeatState,
  SeatIndex,
  SoloPersonalBests,
  Topic,
} from '../game/types';
import {
  RESUME_COUNTDOWN_STEP_MS,
  RESUME_COUNTDOWN_TOTAL_MS,
  getResumeCountdownValue,
  type ResumeCountdownValue,
} from '../utils/shellNavigation';

export interface LocalGameConfig {
  mode: Extract<GameMode, 'bots' | 'solo'>;
  topic: Topic;
  passingMode: PassingMode;
  difficulty: Difficulty;
  totalRounds: 3 | 5;
  playerName?: string;
  houseRules?: HouseRulesState;
}

type TimerHandle = ReturnType<typeof setTimeout>;

export function useLocalGame(onSoloBestUpdated?: (bests: SoloPersonalBests) => void) {
  const [authState, setAuthState] = useState<AuthoritativeMatchState | null>(null);
  const [tooltipMsg, setTooltipMsg] = useState<string | null>(null);
  const [paused, setPausedState] = useState(false);
  const [resumeCountdown, setResumeCountdown] = useState<ResumeCountdownValue>(null);

  const authRef = useRef<AuthoritativeMatchState | null>(null);
  authRef.current = authState;

  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const resumeCountdownRef = useRef<ResumeCountdownValue>(null);
  resumeCountdownRef.current = resumeCountdown;

  const pausedAtRef = useRef<number | null>(null);
  const lockOpenedPerfRef = useRef<number>(0);

  // Split timer pools so normal Classic/Rush passes NEVER cancel pending bot LOCK! or bot bluff-panic timers
  const passTimersRef = useRef<Set<TimerHandle>>(new Set());
  const lockTimersRef = useRef<Set<TimerHandle>>(new Set());
  const bluffTimersRef = useRef<Set<TimerHandle>>(new Set());
  const resumeTimersRef = useRef<Set<TimerHandle>>(new Set());
  const pendingBotLockSeatsRef = useRef<Set<SeatIndex>>(new Set());
  const respondedBluffKeysRef = useRef<Set<string>>(new Set());

  const tooltipTimerRef = useRef<TimerHandle | null>(null);
  const lastRushTickSecRef = useRef<number>(-1);

  const clearPool = useCallback((pool: Set<TimerHandle>) => {
    for (const t of pool) {
      clearTimeout(t);
    }
    pool.clear();
  }, []);

  const clearAllPools = useCallback(() => {
    clearPool(passTimersRef.current);
    clearPool(lockTimersRef.current);
    clearPool(bluffTimersRef.current);
    clearPool(resumeTimersRef.current);
    pendingBotLockSeatsRef.current.clear();
    respondedBluffKeysRef.current.clear();
  }, [clearPool]);

  const scheduleInPool = useCallback((pool: Set<TimerHandle>, fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      pool.delete(t);
      fn();
    }, ms);
    pool.add(t);
  }, []);

  const showTooltip = useCallback((msg: string) => {
    setTooltipMsg(msg);
    if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = setTimeout(() => {
      tooltipTimerRef.current = null;
      setTooltipMsg(null);
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      clearAllPools();
      if (tooltipTimerRef.current) {
        clearTimeout(tooltipTimerRef.current);
        tooltipTimerRef.current = null;
      }
    };
  }, [clearAllPools]);

  const shiftTimestampsForPauseDelta = useCallback((delta: number) => {
    if (delta <= 0) return;
    setAuthState((cur) => {
      if (!cur) return cur;
      const shiftedSeats = cur.seats.map((s) => ({
        ...s,
        fakeLockCooldownUntil:
          s.fakeLockCooldownUntil > 0 ? s.fakeLockCooldownUntil + delta : 0,
        lockStunUntil: s.lockStunUntil > 0 ? s.lockStunUntil + delta : 0,
      })) as [PlayerSeatState, PlayerSeatState, PlayerSeatState, PlayerSeatState];

      return {
        ...cur,
        rushBeatEndsAt: cur.rushBeatEndsAt + delta,
        roundStartedAt: cur.roundStartedAt + delta,
        lockOpenedAt: cur.lockOpenedAt !== null ? cur.lockOpenedAt + delta : null,
        pileOnEndsAt: cur.pileOnEndsAt !== null ? cur.pileOnEndsAt + delta : null,
        teacherFreezeUntil: cur.teacherFreezeUntil > 0 ? cur.teacherFreezeUntil + delta : 0,
        activeBluff: cur.activeBluff
          ? {
              ...cur.activeBluff,
              triggeredAt: cur.activeBluff.triggeredAt + delta,
              expiresAt: cur.activeBluff.expiresAt + delta,
            }
          : null,
        seats: shiftedSeats,
      };
    });
  }, []);

  const setPaused = useCallback(
    (next: boolean | ((prev: boolean) => boolean), options?: { skipCountdown?: boolean }) => {
      const prev = pausedRef.current;
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (resolved === prev && resumeCountdownRef.current === null) return;

      clearPool(resumeTimersRef.current);

      if (resolved) {
        if (pausedAtRef.current === null) {
          pausedAtRef.current = Date.now();
        }
        resumeCountdownRef.current = null;
        setResumeCountdown(null);
        pausedRef.current = true;
        setPausedState(true);
        clearAllPools();
        return;
      }

      const currentPhase = authRef.current?.phase;
      const shouldRunCountdown =
        !options?.skipCountdown &&
        (currentPhase === 'playing' || currentPhase === 'slap_open');

      if (!shouldRunCountdown) {
        resumeCountdownRef.current = null;
        setResumeCountdown(null);
        pausedRef.current = false;
        setPausedState(false);
        if (pausedAtRef.current !== null) {
          const delta = Math.max(0, Date.now() - pausedAtRef.current);
          pausedAtRef.current = null;
          shiftTimestampsForPauseDelta(delta);
        }
        return;
      }

      // Close Pause modal immediately and display 3 · 2 · 1 overlay for 1.2s before unfreezing
      const countdownStartedAt = Date.now();
      resumeCountdownRef.current = getResumeCountdownValue(0);
      setResumeCountdown(3);
      soundEngine.playStopwatchTick(false);

      scheduleInPool(
        resumeTimersRef.current,
        () => {
          resumeCountdownRef.current = getResumeCountdownValue(RESUME_COUNTDOWN_STEP_MS);
          setResumeCountdown(2);
          soundEngine.playStopwatchTick(false);
        },
        RESUME_COUNTDOWN_STEP_MS
      );

      scheduleInPool(
        resumeTimersRef.current,
        () => {
          resumeCountdownRef.current = getResumeCountdownValue(RESUME_COUNTDOWN_STEP_MS * 2);
          setResumeCountdown(1);
          soundEngine.playStopwatchTick(true);
        },
        RESUME_COUNTDOWN_STEP_MS * 2
      );

      scheduleInPool(
        resumeTimersRef.current,
        () => {
          resumeCountdownRef.current = null;
          setResumeCountdown(null);
          pausedRef.current = false;
          setPausedState(false);
          const pausedSince = pausedAtRef.current ?? countdownStartedAt;
          const delta = Math.max(0, Date.now() - pausedSince);
          pausedAtRef.current = null;
          shiftTimestampsForPauseDelta(delta);
        },
        RESUME_COUNTDOWN_TOTAL_MS
      );
    },
    [clearAllPools, clearPool, scheduleInPool, shiftTimestampsForPauseDelta]
  );

  const saveSoloIfFinished = useCallback(
    (next: AuthoritativeMatchState) => {
      if (next.mode === 'solo' && next.phase === 'match_end') {
        const updated = saveSoloRunResult({
          totalMs: next.soloTotalMs,
          roundTimesMs: next.soloRoundTimesMs,
          bestReactionMs: next.soloBestSlapMs,
          falseLocks: next.soloFalseLocks,
        });
        onSoloBestUpdated?.(updated);
      }
    },
    [onSoloBestUpdated]
  );

  const triggerLockForSeat = useCallback(
    (seatIndex: SeatIndex) => {
      const current = authRef.current;
      if (!current || current.phase !== 'playing') return;

      const res = pressLockButton(current, seatIndex, Date.now());
      if (res.outcome === 'ignored') return;

      if (res.outcome === 'valid_lock') {
        clearAllPools();
        soundEngine.playDeskSlap();
        lockOpenedPerfRef.current = performance.now();
        setAuthState(res.state);

        if (res.state.phase === 'round_end' || res.state.phase === 'match_end') {
          soundEngine.playWinFanfare();
          saveSoloIfFinished(res.state);
          return;
        }

        const lockedRound = res.state.currentRound;

        for (const seat of res.state.seats) {
          if (seat.isBot && seat.seatIndex !== seatIndex) {
            const delay = getBotReactionDelayMs(res.state.difficulty, Math.random, seat.botPersona);
            scheduleInPool(
              lockTimersRef.current,
              () => {
                const latest = authRef.current;
                if (
                  !latest ||
                  latest.phase !== 'slap_open' ||
                  latest.currentRound !== lockedRound ||
                  pausedRef.current
                ) {
                  return;
                }
                const slapRes = recordSlap(latest, seat.seatIndex, delay, Date.now());
                if (slapRes.accepted) {
                  soundEngine.playDeskSlap();
                  setAuthState(slapRes.state);
                  if (slapRes.allSlapped) {
                    clearAllPools();
                    soundEngine.playWinFanfare();
                    saveSoloIfFinished(slapRes.state);
                  }
                }
              },
              delay
            );
          }
        }

        scheduleInPool(
          lockTimersRef.current,
          () => {
            const latest = authRef.current;
            if (
              latest &&
              latest.phase === 'slap_open' &&
              latest.currentRound === lockedRound &&
              !pausedRef.current
            ) {
              clearAllPools();
              const done = finalizeRoundFromSlaps(latest, Date.now());
              setAuthState(done);
              soundEngine.playWinFanfare();
              saveSoloIfFinished(done);
            }
          },
          PILE_ON_WINDOW_MS
        );
        return;
      }

      soundEngine.playPenaltyBuzz();
      setAuthState(res.state);
    },
    [clearAllPools, saveSoloIfFinished, scheduleInPool]
  );

  const triggerBluffForSeat = useCallback(
    (seatIndex: SeatIndex) => {
      const latest = authRef.current;
      if (!latest || latest.phase !== 'playing' || pausedRef.current) return false;

      const now = Date.now();
      const res = triggerFakeLock(latest, seatIndex, now);
      if (!res.ok) {
        if (seatIndex === 0) {
          soundEngine.playPencilTap();
          showTooltip(res.reason);
        }
        return false;
      }

      if (res.state.lastStamp?.type === 'teacher_caught') {
        soundEngine.playPenaltyBuzz();
        setAuthState(res.state);
        return false;
      }

      soundEngine.playBluffSwoosh();
      setAuthState(res.state);

      const bluffId = res.state.activeBluff?.triggeredAt;
      const bluffRound = res.state.currentRound;
      if (bluffId === undefined) return true;

      for (const seat of res.state.seats) {
        if (seat.isBot && seat.seatIndex !== seatIndex) {
          const panicKey = `${bluffRound}:${bluffId}:${seat.seatIndex}`;
          if (respondedBluffKeysRef.current.has(panicKey)) continue;
          if (shouldBotFallForBluff(seat.hand, res.state.difficulty, Math.random, seat.botPersona)) {
            respondedBluffKeysRef.current.add(panicKey);
            const panicDelay = Math.round(160 + Math.random() * 340);
            scheduleInPool(
              bluffTimersRef.current,
              () => {
                const current = authRef.current;
                if (
                  !current ||
                  current.phase !== 'playing' ||
                  current.currentRound !== bluffRound ||
                  current.activeBluff?.triggeredAt !== bluffId ||
                  pausedRef.current
                ) {
                  return;
                }
                triggerLockForSeat(seat.seatIndex);
              },
              panicDelay
            );
          }
        }
      }

      scheduleInPool(
        bluffTimersRef.current,
        () => {
          const current = authRef.current;
          if (
            !current ||
            current.phase !== 'playing' ||
            current.currentRound !== bluffRound ||
            current.activeBluff?.triggeredAt !== bluffId ||
            pausedRef.current
          ) {
            return;
          }
          const expired = resolveExpiredBluff(current, Date.now());
          if (expired.state !== current) {
            if (expired.backfired) {
              soundEngine.playBluffBackfireBuzz();
            }
            setAuthState(expired.state);
          }
        },
        BAIT_WINDOW_MS + 15
      );
      return true;
    },
    [scheduleInPool, showTooltip, triggerLockForSeat]
  );

  const startLocalMatch = useCallback(
    (cfg: LocalGameConfig) => {
      clearAllPools();
      if (tooltipTimerRef.current) {
        clearTimeout(tooltipTimerRef.current);
        tooltipTimerRef.current = null;
      }
      pausedAtRef.current = null;
      pausedRef.current = false;
      resumeCountdownRef.current = null;
      setResumeCountdown(null);
      setPausedState(false);
      setTooltipMsg(null);
      lastRushTickSecRef.current = -1;
      const fresh = createMatchState({
        mode: cfg.mode,
        topic: cfg.topic,
        passingMode: cfg.passingMode,
        difficulty: cfg.difficulty,
        totalRounds: cfg.mode === 'solo' ? 5 : cfg.totalRounds,
        playerName: cfg.playerName ?? 'You',
        houseRules: cfg.houseRules,
        now: Date.now(),
      });
      setAuthState(fresh);
      soundEngine.playPaperFlip();
    },
    [clearAllPools]
  );

  const stopLocalMatch = useCallback(() => {
    clearAllPools();
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    pausedAtRef.current = null;
    pausedRef.current = false;
    resumeCountdownRef.current = null;
    setResumeCountdown(null);
    setPausedState(false);
    setAuthState(null);
    setTooltipMsg(null);
  }, [clearAllPools]);

  // Classroom House Rule 1: Schedule "Teacher's Coming!" once per round around 5.5s-10.5s
  useEffect(() => {
    if (
      !authState ||
      authState.phase !== 'playing' ||
      paused ||
      !authState.houseRules?.teachersComing ||
      authState.teacherFreezeTriggeredThisRound
    ) {
      return;
    }

    const roundNumber = authState.currentRound;
    const delayMs = Math.round(5500 + Math.random() * 4500);
    const timer = setTimeout(() => {
      const latest = authRef.current;
      if (
        !latest ||
        latest.phase !== 'playing' ||
        latest.currentRound !== roundNumber ||
        pausedRef.current ||
        latest.teacherFreezeTriggeredThisRound
      ) {
        return;
      }
      soundEngine.playPenaltyBuzz();
      setAuthState(triggerTeacherFreeze(latest, Date.now()));
    }, delayMs);

    return () => clearTimeout(timer);
  }, [
    authState?.phase,
    authState?.currentRound,
    authState?.houseRules?.teachersComing,
    authState?.teacherFreezeTriggeredThisRound,
    paused,
  ]);

  // Pool 2 (lockTimersRef): Watch for bots holding 4-of-a-kind
  useEffect(() => {
    if (!authState || authState.phase !== 'playing' || paused) return;

    const scheduledRound = authState.currentRound;
    for (const seat of authState.seats) {
      if (seat.isBot && hasFourOfAKind(seat.hand) !== null) {
        if (!pendingBotLockSeatsRef.current.has(seat.seatIndex)) {
          pendingBotLockSeatsRef.current.add(seat.seatIndex);
          const lockDelay =
            authState.mode === 'solo'
              ? 1450
              : Math.round(380 + Math.random() * 340);
          scheduleInPool(
            lockTimersRef.current,
            () => {
              pendingBotLockSeatsRef.current.delete(seat.seatIndex);
              const latest = authRef.current;
              if (
                !latest ||
                latest.phase !== 'playing' ||
                latest.currentRound !== scheduledRound ||
                pausedRef.current
              ) {
                return;
              }
              if (Date.now() < latest.teacherFreezeUntil) return;
              if (hasFourOfAKind(latest.seats[seat.seatIndex].hand) !== null) {
                triggerLockForSeat(seat.seatIndex);
              }
            },
            lockDelay
          );
        }
      }
    }
  }, [authState, paused, scheduleInPool, triggerLockForSeat]);

  // Pool 1 (passTimersRef): Classic Turn-Based bot passing + autonomous bot bluffing
  useEffect(() => {
    if (!authState || authState.phase !== 'playing' || paused) return;

    const scheduledRound = authState.currentRound;
    if (authState.passingMode === 'classic') {
      const activeSeat = authState.seats[authState.activeTurnSeat];
      if (activeSeat.isBot) {
        const nowForDelay = Date.now();
        const freezeWaitMs = Math.max(0, authState.teacherFreezeUntil - nowForDelay);
        const roundAgeMs = Math.max(0, nowForDelay - authState.roundStartedAt);
        const delay =
          freezeWaitMs +
          getBotPassDelayMs(
            authState.mode,
            authState.difficulty,
            Math.random,
            activeSeat.botPersona,
            {
              hasThreeOfAKind: getMaxMatchCount(activeSeat.hand) === 3,
              suddenSpeedUp: roundAgeMs >= SUDDEN_SPEEDUP_THRESHOLD_MS,
            }
          );
        scheduleInPool(
          passTimersRef.current,
          () => {
            const latest = authRef.current;
            if (
              !latest ||
              latest.phase !== 'playing' ||
              latest.currentRound !== scheduledRound ||
              pausedRef.current
            ) {
              return;
            }
            if (latest.activeTurnSeat !== activeSeat.seatIndex) return;
            const now = Date.now();
            if (now < latest.teacherFreezeUntil) return;

            const currentBot = latest.seats[activeSeat.seatIndex];
            if (hasFourOfAKind(currentBot.hand) !== null && latest.mode !== 'solo') {
              triggerLockForSeat(currentBot.seatIndex);
              return;
            }

            if (
              latest.mode === 'bots' &&
              !latest.activeBluff &&
              shouldBotTriggerBluff(currentBot, latest.difficulty, now)
            ) {
              triggerBluffForSeat(currentBot.seatIndex);
            }

            const postBluff = authRef.current;
            if (!postBluff || postBluff.phase !== 'playing') return;
            const refreshedBot = postBluff.seats[activeSeat.seatIndex];
            const pick = chooseBotChitToPass(
              refreshedBot.hand,
              refreshedBot.lastReceivedItemId,
              postBluff.difficulty,
              Math.random,
              refreshedBot.recentPassedItemIds
            );
            const res = passChitClassic(postBluff, refreshedBot.seatIndex, pick.id, Date.now());
            if (res.ok) {
              soundEngine.playPaperFlip();
              if (
                (res.state.lastStamp?.type === 'table_shake' ||
                  res.state.lastStamp?.type === 'reverse_bench') &&
                res.state.lastStamp.id !== postBluff.lastStamp?.id
              ) {
                soundEngine.playBluffSwoosh();
              }
              setAuthState(res.state);
            }
          },
          delay
        );
      }
    }

    return () => {
      clearPool(passTimersRef.current);
    };
  }, [
    authState?.phase,
    authState?.activeTurnSeat,
    authState?.passesInCurrentRotation,
    authState?.currentRound,
    authState?.passingMode,
    authState?.teacherFreezeUntil,
    paused,
    clearPool,
    scheduleInPool,
    triggerBluffForSeat,
    triggerLockForSeat,
  ]);

  // Fast Simultaneous Rush 2.0s Stopwatch Loop
  useEffect(() => {
    if (!authState || authState.phase !== 'playing' || authState.passingMode !== 'rush' || paused) {
      return;
    }

    const interval = setInterval(() => {
      const latest = authRef.current;
      if (!latest || latest.phase !== 'playing' || latest.passingMode !== 'rush' || pausedRef.current) {
        return;
      }
      const now = Date.now();
      const remainingMs = latest.rushBeatEndsAt - now;

      const bucket = Math.ceil(remainingMs / 500);
      if (bucket !== lastRushTickSecRef.current && bucket >= 1 && bucket <= 3) {
        lastRushTickSecRef.current = bucket;
        soundEngine.playStopwatchTick(bucket === 1);
      }

      if (remainingMs <= 0) {
        lastRushTickSecRef.current = -1;
        const next = resolveSimultaneousRushBeat(latest, now);
        soundEngine.playPaperFlip();
        if (
          (next.lastStamp?.type === 'table_shake' || next.lastStamp?.type === 'reverse_bench') &&
          next.lastStamp.id !== latest.lastStamp?.id
        ) {
          soundEngine.playBluffSwoosh();
        }
        setAuthState(next);

        const beatRound = next.currentRound;
        if (next.mode === 'bots' && !next.activeBluff && now >= next.teacherFreezeUntil) {
          const candidateBot = next.seats.find(
            (s) => s.isBot && shouldBotTriggerBluff(s, next.difficulty, now)
          );
          if (candidateBot) {
            scheduleInPool(
              bluffTimersRef.current,
              () => {
                const cur = authRef.current;
                if (
                  !cur ||
                  cur.phase !== 'playing' ||
                  cur.currentRound !== beatRound ||
                  cur.activeBluff !== null ||
                  pausedRef.current
                ) {
                  return;
                }
                triggerBluffForSeat(candidateBot.seatIndex);
              },
              Math.round(350 + Math.random() * 550)
            );
          }
        }
      }
    }, 80);

    return () => clearInterval(interval);
  }, [
    authState?.phase,
    authState?.passingMode,
    authState?.currentRound,
    paused,
    scheduleInPool,
    triggerBluffForSeat,
  ]);

  const handleSelectChit = useCallback(
    (chitId: string) => {
      const latest = authRef.current;
      if (!latest || latest.phase !== 'playing' || pausedRef.current) return;

      const now = Date.now();
      if (latest.passingMode === 'classic') {
        const res = passChitClassic(latest, 0, chitId, now);
        if (!res.ok) {
          soundEngine.playPencilTap();
          showTooltip(res.reason);
          return;
        }
        if (res.state.lastStamp?.type === 'teacher_caught') {
          soundEngine.playPenaltyBuzz();
        } else {
          soundEngine.playPaperFlip();
        }
        setTooltipMsg(null);
        setAuthState(res.state);
      } else {
        const res = queueChitRush(latest, 0, chitId, now);
        if (!res.ok) {
          soundEngine.playPencilTap();
          showTooltip(res.reason);
          return;
        }
        if (res.state.lastStamp?.type === 'teacher_caught') {
          soundEngine.playPenaltyBuzz();
        } else {
          soundEngine.playPencilTap();
        }
        setTooltipMsg(null);
        setAuthState(res.state);
      }
    },
    [showTooltip]
  );

  const handlePressLockOrSlap = useCallback(() => {
    const latest = authRef.current;
    if (!latest || pausedRef.current) return;

    if (latest.phase === 'playing') {
      triggerLockForSeat(0);
      return;
    }

    if (latest.phase === 'slap_open') {
      const reactionMs = Math.max(
        60,
        Math.round(performance.now() - lockOpenedPerfRef.current)
      );
      const res = recordSlap(latest, 0, reactionMs, Date.now());
      if (res.accepted) {
        soundEngine.playDeskSlap();
        setAuthState(res.state);
        if (res.allSlapped) {
          clearAllPools();
          soundEngine.playWinFanfare();
          saveSoloIfFinished(res.state);
        }
      }
    }
  }, [clearAllPools, saveSoloIfFinished, triggerLockForSeat]);

  const handlePressFakeLock = useCallback(() => {
    triggerBluffForSeat(0);
  }, [triggerBluffForSeat]);

  const handleNextRound = useCallback(() => {
    const latest = authRef.current;
    if (!latest || latest.phase !== 'round_end') return;
    clearAllPools();
    lastRushTickSecRef.current = -1;
    const next = startNewRound(latest, latest.currentRound + 1, Date.now());
    soundEngine.playPaperFlip();
    setAuthState(next);
  }, [clearAllPools]);

  const handleRematch = useCallback(
    (overrideTopic?: Topic) => {
      const latest = authRef.current;
      if (!latest) return;
      startLocalMatch({
        mode: latest.mode === 'solo' ? 'solo' : 'bots',
        topic: overrideTopic ?? latest.topic,
        passingMode: latest.passingMode,
        difficulty: latest.difficulty,
        totalRounds: latest.totalRounds === 5 ? 5 : 3,
        playerName: latest.seats[0].name,
        houseRules: latest.houseRules,
      });
    },
    [startLocalMatch]
  );

  const view: ClientGameView | null = authState ? sanitizeStateForSeat(authState, 0, Date.now()) : null;

  return {
    view,
    paused,
    resumeCountdown,
    setPaused,
    tooltipMsg,
    startLocalMatch,
    stopLocalMatch,
    handleSelectChit,
    handlePressLockOrSlap,
    handlePressFakeLock,
    handleNextRound,
    handleRematch,
  };
}
