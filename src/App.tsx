import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { bgmEngine, resolveBgmMood } from './audio/bgm';
import { soundEngine } from './audio/soundEngine';
import { installGlobalAudioUnlock } from './audio/webAudio';
import { preloadTopicPackArtwork } from './components/cardArtwork';
import { CustomTopicModal } from './components/CustomTopicModal';
import { DeskThemeControls } from './components/DeskBackdrop';
import { PencilMusicNoteSvg, PencilSpeakerSvg } from './components/Doodles';
import { GameTable } from './components/GameTable';
import { HowToPlayModal } from './components/HowToPlayModal';
import { IntroSequence } from './components/IntroSequence';
import { OnlineLobby } from './components/OnlineLobby';
import { RoundRevealModal } from './components/RoundRevealModal';
import { SetupBottomSheet } from './components/SetupBottomSheet';
import { StampBookModal } from './components/StampBookModal';
import { TitleScreen } from './components/TitleScreen';
import {
  evaluateRoundProgression,
  getLevelInfo,
  loadProgression,
  saveProgression,
  type PlayerProgression,
} from './game/progression';
import { loadSoloBests } from './game/soloStorage';
import {
  STARTER_TOPICS,
  deleteSavedCustomTopic,
  loadSavedCustomTopics,
  saveCustomTopicToStorage,
} from './game/topics';
import type {
  Difficulty,
  GameMode,
  HouseRulesState,
  PassingMode,
  SoloPersonalBests,
  Topic,
} from './game/types';
import { useLocalGame } from './hooks/useLocalGame';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useOnlineGame } from './hooks/useOnlineGame';
import {
  hasIntroBeenSeen,
  markIntroSeen,
  resolveIntroLaunchPolicy,
} from './utils/introPolicy';
import { resolveHardwareBackAction } from './utils/shellNavigation';
import {
  isDeskThemeUnlocked,
  loadDeskTheme,
  loadHouseRules,
  loadLeftHandMode,
  loadPlayerProfile,
  loadReducedMotion,
  saveDeskTheme,
  saveHouseRules,
  saveLeftHandMode,
  savePlayerProfile,
  saveReducedMotion,
  type DeskTheme,
  type PlayerProfile,
} from './utils/themeStorage';
import { resolveOnlineSafeTopic, sanitizePlayerNickname } from './utils/ugcSafety';

type AppScreen = 'title' | 'local_playing' | 'online_lobby' | 'online_playing';

export default function App() {
  const initialIntroPolicy = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        shouldShowIntro: true,
        allowSkipAfterMs: null,
        inviteRoomCode: null,
        autostart: false,
      };
    }
    return resolveIntroLaunchPolicy(window.location.search, hasIntroBeenSeen());
  }, []);

  const [screen, setScreen] = useState<AppScreen>('title');
  const [selectedMode, setSelectedMode] = useState<GameMode>('bots');
  const [selectedTopic, setSelectedTopic] = useState<Topic>(STARTER_TOPICS[0]);
  const [passingMode, setPassingMode] = useState<PassingMode>('classic');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [totalRounds, setTotalRounds] = useState<3 | 5>(3);

  const [setupSheetOpen, setSetupSheetOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [stampBookOpen, setStampBookOpen] = useState(false);
  const [customTopicOpen, setCustomTopicOpen] = useState(false);

  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => bgmEngine.isEnabled());
  const [soloBests, setSoloBests] = useState<SoloPersonalBests>(() => loadSoloBests());
  const [progression, setProgression] = useState<PlayerProgression>(() => loadProgression());
  const [savedCustomTopics, setSavedCustomTopics] = useState<Topic[]>(() =>
    loadSavedCustomTopics()
  );
  const [deskTheme, setDeskTheme] = useState<DeskTheme>(() => loadDeskTheme());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => loadReducedMotion());
  const [leftHandMode, setLeftHandMode] = useState<boolean>(() => loadLeftHandMode());
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [houseRules, setHouseRules] = useState<HouseRulesState>(() => loadHouseRules());

  const [showIntro, setShowIntro] = useState<boolean>(initialIntroPolicy.shouldShowIntro);
  const [introCanSkipAfterMs, setIntroCanSkipAfterMs] = useState<number | null>(
    initialIntroPolicy.allowSkipAfterMs
  );

  const levelInfo = useMemo(() => getLevelInfo(progression.xp), [progression.xp]);

  const evaluatedRoundKeyRef = useRef<string | null>(null);
  const matchFalseLocksRef = useRef<number>(0);
  const matchTeacherPenaltiesRef = useRef<number>(0);
  const lastTrackedStampIdRef = useRef<string | null>(null);
  const prevViewerBluffsRef = useRef<number>(0);

  const handleIntroComplete = useCallback(() => {
    markIntroSeen();
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.unlock();
    bgmEngine.unlock();
    soundEngine.playUiPaperTick();
    setIntroCanSkipAfterMs(600);
    setShowIntro(true);
  }, []);

  const handleSelectDeskTheme = useCallback(
    (theme: DeskTheme) => {
      if (!isDeskThemeUnlocked(theme, levelInfo.level)) return;
      soundEngine.unlock();
      bgmEngine.unlock();
      soundEngine.playUiPaperTick();
      setDeskTheme(theme);
      saveDeskTheme(theme);
    },
    [levelInfo.level]
  );

  const handleToggleReducedMotion = useCallback(() => {
    soundEngine.unlock();
    bgmEngine.unlock();
    soundEngine.playUiPaperTick();
    setReducedMotion((prev) => {
      const next = !prev;
      saveReducedMotion(next);
      return next;
    });
  }, []);

  const handleToggleLeftHandMode = useCallback(() => {
    soundEngine.unlock();
    bgmEngine.unlock();
    soundEngine.playUiPaperTick();
    setLeftHandMode((prev) => {
      const next = !prev;
      saveLeftHandMode(next);
      return next;
    });
  }, []);

  const handleUpdatePlayerProfile = useCallback((next: PlayerProfile) => {
    soundEngine.playUiPaperTick();
    setPlayerProfile(next);
    savePlayerProfile(next);
  }, []);

  const handleUpdateHouseRules = useCallback((next: HouseRulesState) => {
    soundEngine.playUiPaperTick();
    setHouseRules(next);
    saveHouseRules(next);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.deskTheme = deskTheme;
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
  }, [deskTheme, reducedMotion]);

  const isOnline = useNetworkStatus();
  const localGame = useLocalGame(setSoloBests);
  const onlineGame = useOnlineGame();

  // Globally unlock shared Web Audio (Intro, SFX & BGM) on first pointerdown/touchstart/keydown
  useEffect(() => {
    const uninstall = installGlobalAudioUnlock(() => {
      soundEngine.unlock();
      bgmEngine.unlock();
    });
    return () => {
      uninstall();
      bgmEngine.dispose();
    };
  }, []);

  // Support ?autostart=1 or ?room=XXXX deep links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      localGame.startLocalMatch({
        mode: 'bots',
        topic: STARTER_TOPICS[0],
        passingMode: 'classic',
        difficulty: 'medium',
        totalRounds: 3,
        houseRules,
      });
      setScreen('local_playing');
    } else if (params.get('room')?.trim()) {
      setSelectedMode('online');
      setScreen('online_lobby');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hardware / Browser Back button handling (closes open modal/sheet or pauses active match instead of exiting WebView)
  useEffect(() => {
    try {
      window.history.pushState({ lockShell: true }, '');
    } catch {
      // Ignore history API restrictions
    }
    const onPopState = () => {
      const activePhase =
        screen === 'local_playing' ? localGame.view?.phase : onlineGame.view?.phase;
      const isRevealModalOpen =
        activePhase === 'round_end' || activePhase === 'match_end';

      const action = resolveHardwareBackAction({
        howToPlayOpen,
        stampBookOpen,
        customTopicOpen,
        setupSheetOpen,
        screen,
        localPaused: localGame.paused,
        isRevealModalOpen,
      });

      if (action === 'close_custom_topic') {
        setCustomTopicOpen(false);
      } else if (action === 'close_how_to_play') {
        setHowToPlayOpen(false);
      } else if (action === 'close_stamp_book') {
        setStampBookOpen(false);
      } else if (action === 'close_setup_sheet') {
        setSetupSheetOpen(false);
      } else if (action === 'pause_local_match') {
        localGame.setPaused(true);
      } else if (action === 'leave_online_lobby' || action === 'leave_online_match') {
        onlineGame.disconnect();
        setScreen('title');
      }

      if (action !== 'noop') {
        try {
          window.history.pushState({ lockShell: true }, '');
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    customTopicOpen,
    howToPlayOpen,
    localGame,
    onlineGame,
    screen,
    setupSheetOpen,
    stampBookOpen,
  ]);

  // Auto-transition between online lobby and online playing based on authoritative server phase
  useEffect(() => {
    if (screen === 'online_lobby' && onlineGame.view && onlineGame.view.phase !== 'lobby') {
      setScreen('online_playing');
    } else if (screen === 'online_playing' && onlineGame.view && onlineGame.view.phase === 'lobby') {
      setScreen('online_lobby');
    }
  }, [screen, onlineGame.view]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    if (screen === 'title' || screen === 'online_lobby') {
      document.body.dataset.state = 'title';
      return;
    }
    if (screen === 'local_playing') {
      if (localGame.paused) {
        document.body.dataset.state = 'paused';
      } else if (localGame.view?.phase === 'match_end') {
        document.body.dataset.state = 'gameover';
      } else {
        document.body.dataset.state = 'playing';
      }
      return;
    }
    if (screen === 'online_playing') {
      if (onlineGame.view?.phase === 'match_end') {
        document.body.dataset.state = 'gameover';
      } else {
        document.body.dataset.state = 'playing';
      }
    }
  }, [screen, localGame.paused, localGame.view?.phase, onlineGame.view?.phase]);

  // Sync procedural BGM master mute, pause state, and game-reactive tempo/mood
  useEffect(() => {
    bgmEngine.setMasterMuted(muted);
  }, [muted]);

  useEffect(() => {
    const isGamePaused =
      screen === 'local_playing' && (localGame.paused || localGame.resumeCountdown !== null);
    bgmEngine.setPaused(isGamePaused);
  }, [screen, localGame.paused, localGame.resumeCountdown]);

  const currentBgmPassingMode =
    screen === 'local_playing'
      ? localGame.view?.passingMode ?? passingMode
      : screen === 'online_playing'
        ? onlineGame.view?.passingMode ?? passingMode
        : passingMode;
  const currentBgmPhase =
    screen === 'local_playing'
      ? localGame.view?.phase
      : screen === 'online_playing'
         ? onlineGame.view?.phase
         : undefined;

  useEffect(() => {
    const mood = resolveBgmMood({
      screen,
      passingMode: currentBgmPassingMode,
      phase: currentBgmPhase,
    });
    bgmEngine.setMood(mood);
    document.body.dataset.bgmMood = mood;
  }, [screen, currentBgmPassingMode, currentBgmPhase]);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    bgmEngine.unlock();
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
    bgmEngine.setMasterMuted(nextMuted);
    if (!nextMuted) soundEngine.playUiPaperTick();
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    bgmEngine.unlock();
    const nextEnabled = bgmEngine.toggleEnabled();
    setMusicEnabled(nextEnabled);
    soundEngine.playUiPaperTick();
  }, []);

  const handlePrimaryStart = useCallback(() => {
    soundEngine.unlock();
    bgmEngine.unlock();
    soundEngine.playCtaClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setSetupSheetOpen(false);
    void preloadTopicPackArtwork(selectedTopic.id);

    if (selectedMode === 'online') {
      onlineGame.setError(null);
      setScreen('online_lobby');
      return;
    }

    localGame.startLocalMatch({
      mode: selectedMode === 'solo' ? 'solo' : 'bots',
      topic: selectedTopic,
      passingMode,
      difficulty,
      totalRounds: selectedMode === 'solo' ? 5 : totalRounds,
      houseRules,
    });
    setScreen('local_playing');
  }, [
    difficulty,
    houseRules,
    localGame,
    onlineGame,
    passingMode,
    selectedMode,
    selectedTopic,
    totalRounds,
  ]);

  const handleNextTopicRematch = useCallback(() => {
    soundEngine.playCtaClick();
    const allTopics = [...STARTER_TOPICS, ...savedCustomTopics];
    const curIdx = allTopics.findIndex((t) => t.id === selectedTopic.id);
    const nextTopic = allTopics[(curIdx + 1) % allTopics.length] ?? STARTER_TOPICS[0];
    setSelectedTopic(nextTopic);
    void preloadTopicPackArtwork(nextTopic.id);
    if (screen === 'local_playing') {
      localGame.handleRematch(nextTopic);
    }
  }, [localGame, savedCustomTopics, screen, selectedTopic.id]);

  const handleSaveCustomTopic = useCallback((topic: Topic) => {
    const updated = saveCustomTopicToStorage(topic);
    setSavedCustomTopics(updated);
    // UGC safety: custom topics are strictly local-only and never pushed to Online Rooms
    setSelectedTopic(topic);
    soundEngine.playCtaClick();
  }, []);

  const handleStartLocalFromOnline = useCallback(
    (mode: 'bots' | 'solo', rawName: string, topic: Topic) => {
      soundEngine.unlock();
      bgmEngine.unlock();
      soundEngine.playCtaClick();
      const safeTopic = resolveOnlineSafeTopic(topic);
      const safeName = sanitizePlayerNickname(rawName).nickname;
      setSelectedMode(mode);
      setSelectedTopic(safeTopic);
      void preloadTopicPackArtwork(safeTopic.id);
      localGame.startLocalMatch({
        mode,
        topic: safeTopic,
        passingMode,
        difficulty,
        totalRounds: mode === 'solo' ? 5 : totalRounds,
        playerName: safeName,
        houseRules,
      });
      setScreen('local_playing');
    },
    [difficulty, houseRules, localGame, passingMode, totalRounds]
  );

  const handleDeleteCustomTopic = useCallback(
    (topicId: string) => {
      const updated = deleteSavedCustomTopic(topicId);
      setSavedCustomTopics(updated);
      setSelectedTopic((curr) => (curr.id === topicId ? STARTER_TOPICS[0] : curr));
      soundEngine.playUiPaperTick();
    },
    []
  );

  const handleExitToTitle = useCallback(() => {
    localGame.stopLocalMatch();
    onlineGame.disconnect();
    setShowIntro(false);
    setScreen('title');
  }, [localGame, onlineGame]);

  const activeView = screen === 'local_playing' ? localGame.view : onlineGame.view;
  const activeTooltip =
    screen === 'local_playing' ? localGame.tooltipMsg : onlineGame.tooltipMsg;

  // Track viewer false-locks & teacher penalties per match and award local XP / Daily Challenge / 16 Stamps
  useEffect(() => {
    if (!activeView || (screen !== 'local_playing' && screen !== 'online_playing')) return;

    const mySeat = activeView.seats[activeView.viewerSeat];
    if (!mySeat) return;

    if (activeView.phase === 'playing' && activeView.currentRound === 1 && activeView.log.length <= 2) {
      matchFalseLocksRef.current = 0;
      matchTeacherPenaltiesRef.current = 0;
      prevViewerBluffsRef.current = mySeat.bluffsLanded;
      evaluatedRoundKeyRef.current = null;
    }

    if (
      activeView.lastStamp &&
      activeView.lastStamp.id !== lastTrackedStampIdRef.current &&
      activeView.lastStamp.seatIndex === activeView.viewerSeat
    ) {
      if (
        activeView.lastStamp.type === 'false_lock' ||
        activeView.lastStamp.type === 'baited'
      ) {
        lastTrackedStampIdRef.current = activeView.lastStamp.id;
        matchFalseLocksRef.current += 1;
      } else if (activeView.lastStamp.type === 'teacher_caught') {
        lastTrackedStampIdRef.current = activeView.lastStamp.id;
        matchTeacherPenaltiesRef.current += 1;
      }
    }

    if (activeView.phase === 'round_end' || activeView.phase === 'match_end') {
      const roundKey = `${screen}:${activeView.topic.id}:${activeView.currentRound}:${activeView.phase}:${activeView.roundStartedAt}`;
      if (evaluatedRoundKeyRef.current === roundKey) return;
      evaluatedRoundKeyRef.current = roundKey;

      const wonRound = activeView.lockWinnerSeat === activeView.viewerSeat;
      const bluffsLandedThisRound = Math.max(0, mySeat.bluffsLanded - prevViewerBluffsRef.current);
      prevViewerBluffsRef.current = mySeat.bluffsLanded;

      const sortedByScore = [...activeView.seats].sort((a, b) => b.score - a.score);
      const wonMatch =
        activeView.phase === 'match_end' &&
        (activeView.mode === 'solo' || sortedByScore[0]?.seatIndex === activeView.viewerSeat);

      const houseRulesActive = Boolean(
        activeView.houseRules?.teachersComing || activeView.houseRules?.reverseBench
      );

      setProgression((prev) => {
        const result = evaluateRoundProgression(prev, {
          wonRound,
          usedFakeLockThisRound: mySeat.fakeLockUsesLeft < 2,
          bluffsLandedThisRound,
          baitedBotPersonas: mySeat.baitedBotPersonas ?? [],
          reactionMs: mySeat.slapTimeMs,
          roundDurationMs: Math.max(0, Date.now() - activeView.roundStartedAt),
          topicId: activeView.topic.id,
          passingMode: activeView.passingMode,
          isMatchEnd: activeView.phase === 'match_end',
          wonMatch,
          falseLocksInMatch: matchFalseLocksRef.current,
          houseRulesActive,
          teachersComingActive: Boolean(activeView.houseRules?.teachersComing),
          teacherPenaltiesInRound: matchTeacherPenaltiesRef.current,
        });
        saveProgression(result.progression);
        return result.progression;
      });
    }
  }, [activeView, screen]);

  const viewTransition = reducedMotion
    ? { duration: 0.14 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="app-viewport-shell">
      {screen === 'title' && (
        <>
          <motion.div
            key="title-view"
            initial={false}
            animate={
              showIntro
                ? reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0.96, scale: 0.988 }
                : { opacity: 1, scale: 1 }
            }
            transition={viewTransition}
            aria-hidden={showIntro ? true : undefined}
            className={showIntro ? 'pointer-events-none select-none' : undefined}
          >
            <TitleScreen
              selectedMode={selectedMode}
              onSelectMode={(m) => {
                soundEngine.playUiPaperTick();
                setSelectedMode(m);
                if (m === 'online' && selectedTopic.isCustom) {
                  setSelectedTopic(resolveOnlineSafeTopic(selectedTopic));
                }
              }}
              selectedTopic={selectedMode === 'online' ? resolveOnlineSafeTopic(selectedTopic) : selectedTopic}
              disableKeyboardStart={
                showIntro || setupSheetOpen || howToPlayOpen || stampBookOpen || customTopicOpen
              }
              progression={progression}
              playerProfile={playerProfile}
              deskTheme={deskTheme}
              reducedMotion={reducedMotion}
              muted={muted}
              onToggleMute={handleToggleMute}
              musicEnabled={musicEnabled}
              onToggleMusic={handleToggleMusic}
              onOpenHowToPlay={() => {
                soundEngine.playUiPaperTick();
                setHowToPlayOpen(true);
              }}
              onOpenStampBook={() => {
                soundEngine.playUiPaperTick();
                setStampBookOpen(true);
              }}
              onOpenSetupSheet={() => {
                soundEngine.playUiPaperTick();
                setSetupSheetOpen(true);
              }}
              onReplayIntro={handleReplayIntro}
              onPrimaryStart={handlePrimaryStart}
            />
          </motion.div>

          <SetupBottomSheet
            open={setupSheetOpen}
            onClose={() => {
              soundEngine.playUiPaperTick();
              setSetupSheetOpen(false);
            }}
            selectedMode={selectedMode}
            isOnline={isOnline}
            backendConfigured={onlineGame.backendStatus.isConfigured}
            selectedTopic={selectedMode === 'online' ? resolveOnlineSafeTopic(selectedTopic) : selectedTopic}
            onSelectTopic={(t) => {
              soundEngine.playUiPaperTick();
              setSelectedTopic(selectedMode === 'online' ? resolveOnlineSafeTopic(t) : t);
            }}
            savedCustomTopics={savedCustomTopics}
            onDeleteCustomTopic={handleDeleteCustomTopic}
            onOpenCustomTopic={() => {
              if (selectedMode === 'online') return;
              soundEngine.playCtaClick();
              setCustomTopicOpen(true);
            }}
            passingMode={passingMode}
            onSelectPassingMode={(pm) => {
              soundEngine.playUiPaperTick();
              setPassingMode(pm);
            }}
            difficulty={difficulty}
            onSelectDifficulty={(d) => {
              soundEngine.playUiPaperTick();
              setDifficulty(d);
            }}
            totalRounds={totalRounds}
            onSelectTotalRounds={(r) => {
              soundEngine.playUiPaperTick();
              setTotalRounds(r);
            }}
            soloBests={soloBests}
            deskTheme={deskTheme}
            onSelectDeskTheme={handleSelectDeskTheme}
            playerLevel={levelInfo.level}
            playerProfile={playerProfile}
            onUpdatePlayerProfile={handleUpdatePlayerProfile}
            houseRules={houseRules}
            onUpdateHouseRules={handleUpdateHouseRules}
            reducedMotion={reducedMotion}
            onToggleReducedMotion={handleToggleReducedMotion}
            leftHandMode={leftHandMode}
            onToggleLeftHandMode={handleToggleLeftHandMode}
          />

          {showIntro && (
            <IntroSequence
              onComplete={handleIntroComplete}
              canSkipAfterMs={introCanSkipAfterMs}
            />
          )}
        </>
      )}

      {screen === 'online_lobby' && (
        <motion.div
          key="online-lobby-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={viewTransition}
        >
          <OnlineLobby
            view={onlineGame.view}
            status={onlineGame.status}
            error={onlineGame.error}
            tooltipMsg={onlineGame.tooltipMsg}
            selectedTopic={resolveOnlineSafeTopic(selectedTopic)}
            isOnline={isOnline}
            backendConfigured={onlineGame.backendStatus.isConfigured}
            deskTheme={deskTheme}
            onSelectDeskTheme={handleSelectDeskTheme}
            reducedMotion={reducedMotion}
            onToggleReducedMotion={handleToggleReducedMotion}
            onCreateRoom={(name, settings) => {
              soundEngine.playCtaClick();
              void onlineGame.createRoom(name, settings);
            }}
            onJoinRoom={(code, name) => {
              soundEngine.playCtaClick();
              void onlineGame.joinRoom(code, name);
            }}
            onStartLocalBots={(name, topic) => handleStartLocalFromOnline('bots', name, topic)}
            onStartSoloSpeedRun={(name, topic) => handleStartLocalFromOnline('solo', name, topic)}
            onUpdateSettings={(s) => {
              soundEngine.playUiPaperTick();
              onlineGame.updateSettings(s);
            }}
            onKickPlayer={(seatIndex) => {
              soundEngine.playUiPaperTick();
              onlineGame.kickPlayer(seatIndex);
            }}
            onStartMatch={() => {
              soundEngine.playPaperFlip();
              onlineGame.startMatch();
            }}
            onLeave={handleExitToTitle}
          />
        </motion.div>
      )}

      {(screen === 'local_playing' || screen === 'online_playing') && activeView && (
        <motion.div
          key={`match-view-${screen}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={viewTransition}
        >
          <GameTable
            view={activeView}
            tooltipMsg={activeTooltip}
            muted={muted}
            musicEnabled={musicEnabled}
            pingMs={screen === 'online_playing' ? onlineGame.pingMs : undefined}
            clockOffsetMs={screen === 'online_playing' ? onlineGame.clockOffsetMs : 0}
            paused={
              screen === 'local_playing'
                ? localGame.paused || localGame.resumeCountdown !== null
                : false
            }
            deskTheme={deskTheme}
            onSelectDeskTheme={handleSelectDeskTheme}
            reducedMotion={reducedMotion}
            onToggleReducedMotion={handleToggleReducedMotion}
            leftHandMode={leftHandMode}
            playerLevel={levelInfo.level}
            soloBests={soloBests}
            onToggleMute={handleToggleMute}
            onToggleMusic={handleToggleMusic}
            onOpenHowToPlay={() => {
              soundEngine.playUiPaperTick();
              setHowToPlayOpen(true);
            }}
            onPauseOrExit={() => {
              soundEngine.playUiPaperTick();
              if (screen === 'online_playing') {
                handleExitToTitle();
              } else {
                localGame.setPaused((p) => !p);
              }
            }}
            onSelectChit={(chitId) => {
              if (screen === 'local_playing') {
                localGame.handleSelectChit(chitId);
              } else {
                onlineGame.selectChit(chitId);
              }
            }}
            onPressLockOrSlap={() => {
              if (screen === 'local_playing') {
                localGame.handlePressLockOrSlap();
              } else {
                onlineGame.pressLockOrSlap();
              }
            }}
            onPressFakeLock={() => {
              if (screen === 'local_playing') {
                localGame.handlePressFakeLock();
              } else {
                onlineGame.pressFakeLock();
              }
            }}
          />

          {/* 3 · 2 · 1 Resume Countdown Overlay */}
          <AnimatePresence>
            {screen === 'local_playing' && localGame.resumeCountdown !== null && (
              <motion.div
                key="resume-countdown-overlay"
                data-testid="resume-countdown-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 pointer-events-auto"
              >
                <div className="sticky-note rounded-2xl border-[3px] border-stone-900 px-8 py-5 text-center shadow-[6px_6px_0_#1C1917]">
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-stone-700">
                    Resuming Match
                  </div>
                  <div
                    data-testid="resume-countdown-number"
                    className="font-display text-5xl sm:text-6xl text-red-700 mt-1"
                  >
                    {localGame.resumeCountdown}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Round-End Reveal & Final Match Over Modal */}
          <RoundRevealModal
            view={activeView}
            isHost={
              screen === 'local_playing' ||
              Boolean(activeView.seats[activeView.viewerSeat]?.isHost)
            }
            soloBests={soloBests}
            deskTheme={deskTheme}
            reducedMotion={reducedMotion}
            playerProfile={playerProfile}
            playerLevel={levelInfo.level}
            winStreak={progression.winStreak}
            onNextRound={() => {
              if (screen === 'local_playing') {
                localGame.handleNextRound();
              } else {
                onlineGame.nextRound();
              }
            }}
            onRematch={() => {
              if (screen === 'local_playing') {
                localGame.handleRematch();
              } else {
                onlineGame.rematch();
              }
            }}
            onNextTopic={screen === 'local_playing' ? handleNextTopicRematch : undefined}
            onExit={handleExitToTitle}
          />

          {/* Pause Modal (Local Modes) */}
          <AnimatePresence>
            {screen === 'local_playing' && localGame.paused && (
              <motion.div
                key="pause-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pause-modal-title"
              >
                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
                  transition={
                    reducedMotion
                      ? { duration: 0.12 }
                      : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="sticky-note w-full max-w-sm p-6 text-center space-y-4"
                >
                  <h2 id="pause-modal-title" className="font-ui font-bold uppercase tracking-tight text-2xl text-stone-900">
                    Game Paused
                  </h2>
                  <p className="font-mono text-xs font-medium text-stone-700">
                    Round {activeView.currentRound}/{activeView.totalRounds} · {activeView.topic.title}
                  </p>
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      data-testid="resume-match-btn"
                      onClick={() => {
                        soundEngine.playCtaClick();
                        localGame.setPaused(false);
                      }}
                      className="pencil-btn-ink font-ui font-bold uppercase tracking-tight w-full py-2.5 text-base min-h-[46px]"
                    >
                      Resume Match (3·2·1)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiPaperTick();
                        localGame.setPaused(false);
                        localGame.handleRematch();
                      }}
                      className="pencil-btn font-ui font-bold tracking-tight w-full py-2.5 text-sm sm:text-base min-h-[44px]"
                    >
                      Restart Match
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiPaperTick();
                        handleExitToTitle();
                      }}
                      className="pencil-btn font-ui font-bold tracking-tight w-full py-2.5 text-sm sm:text-base min-h-[44px]"
                    >
                      Back to Title
                    </button>
                  </div>
                  <div className="pt-3 border-t border-stone-800/20 space-y-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-xs font-bold text-stone-700">Audio</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid="pause-music-toggle"
                          aria-pressed={musicEnabled}
                          aria-label={musicEnabled ? 'Turn background music off' : 'Turn background music on'}
                          onClick={handleToggleMusic}
                          className="pencil-btn font-ui tracking-tight px-2.5 h-9 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 whitespace-nowrap"
                        >
                          <PencilMusicNoteSvg enabled={musicEnabled && !muted} className="w-4 h-4" />
                          <span>{musicEnabled ? 'Music: On' : 'Music: Off'}</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={!muted}
                          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                          onClick={handleToggleMute}
                          className="pencil-btn font-ui tracking-tight px-2.5 h-9 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 whitespace-nowrap"
                        >
                          <PencilSpeakerSvg muted={muted} className="w-4 h-4" />
                          <span>{muted ? 'SFX: Muted' : 'SFX: On'}</span>
                        </button>
                      </div>
                    </div>
                    <DeskThemeControls
                      theme={deskTheme}
                      onSelectTheme={handleSelectDeskTheme}
                      reducedMotion={reducedMotion}
                      onToggleReducedMotion={handleToggleReducedMotion}
                      playerLevel={levelInfo.level}
                      compact
                    />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Global Notebook Modals */}
      <HowToPlayModal
        open={howToPlayOpen}
        reducedMotion={reducedMotion}
        onClose={() => {
          soundEngine.playUiPaperTick();
          setHowToPlayOpen(false);
        }}
      />
      <StampBookModal
        open={stampBookOpen}
        progression={progression}
        playerProfile={playerProfile}
        onUpdatePlayerProfile={handleUpdatePlayerProfile}
        reducedMotion={reducedMotion}
        onClose={() => {
          soundEngine.playUiPaperTick();
          setStampBookOpen(false);
        }}
      />
      <CustomTopicModal
        open={customTopicOpen}
        initialTopic={selectedTopic}
        reducedMotion={reducedMotion}
        onClose={() => {
          soundEngine.playUiPaperTick();
          setCustomTopicOpen(false);
        }}
        onSave={handleSaveCustomTopic}
      />
    </div>
  );
}
