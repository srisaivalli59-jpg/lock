import React, { useMemo, useState } from 'react';
import { STARTER_TOPICS } from '../game/topics';
import type { ClientGameView, PassingMode, RoomSettingsUpdate, SeatIndex, Topic } from '../game/types';
import { OFFLINE_PLAYABILITY_NOTICE, ONLINE_PREVIEW_LABEL } from '../utils/onlineBackend';
import type { DeskTheme } from '../utils/themeStorage';
import {
  DEFAULT_SAFE_NICKNAME,
  MAX_NICKNAME_LENGTH,
  resolveOnlineSafeTopic,
  sanitizePlayerNickname,
} from '../utils/ugcSafety';
import { DeskBackdrop, DeskThemeControls } from './DeskBackdrop';
import { AvatarSketchSvg, MaskingTapeSvg, PaperClipSvg } from './Doodles';

interface OnlineLobbyProps {
  view: ClientGameView | null;
  status: 'idle' | 'connecting' | 'connected' | 'error';
  error: string | null;
  tooltipMsg: string | null;
  selectedTopic: Topic;
  isOnline: boolean;
  backendConfigured: boolean;
  deskTheme: DeskTheme;
  onSelectDeskTheme: (theme: DeskTheme) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onCreateRoom: (playerName: string, settings?: RoomSettingsUpdate) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onStartLocalBots: (playerName: string, topic: Topic) => void;
  onStartSoloSpeedRun: (playerName: string, topic: Topic) => void;
  onKickPlayer: (seatIndex: SeatIndex) => void;
  onUpdateSettings: (settings: RoomSettingsUpdate) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export function OnlineLobby({
  view,
  status,
  error,
  tooltipMsg,
  selectedTopic,
  isOnline,
  backendConfigured,
  deskTheme,
  onSelectDeskTheme,
  reducedMotion,
  onToggleReducedMotion,
  onCreateRoom,
  onJoinRoom,
  onStartLocalBots,
  onStartSoloSpeedRun,
  onKickPlayer,
  onUpdateSettings,
  onStartMatch,
  onLeave,
}: OnlineLobbyProps) {
  const safeInitialTopic = useMemo(() => resolveOnlineSafeTopic(selectedTopic), [selectedTopic]);
  const [previewTopic, setPreviewTopic] = useState<Topic>(safeInitialTopic);
  const [playerName, setPlayerName] = useState(DEFAULT_SAFE_NICKNAME);
  const [nameFlagNotice, setNameFlagNotice] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const canConnectLive = isOnline && backendConfigured;

  const commitSafeNickname = (raw: string): string => {
    const result = sanitizePlayerNickname(raw);
    setPlayerName(result.nickname);
    if (result.wasFlagged) {
      setNameFlagNotice(
        `Display name reset to "${DEFAULT_SAFE_NICKNAME}" for classroom-friendly play.`
      );
    } else {
      setNameFlagNotice(null);
    }
    return result.nickname;
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  // Pre-Room Create / Join Form (or Honest v1.0 Local Room Preview / Offline Guard)
  if (!view || !view.roomCode) {
    return (
      <DeskBackdrop theme={deskTheme} reducedMotion={reducedMotion} className="py-6">
        <div className="w-full max-w-2xl mx-auto p-4 sm:p-6">
          <div className="notebook-paper rounded-2xl relative border-[3px] border-stone-900 shadow-[6px_6px_0_#1C1917] p-5 sm:p-7 pl-9 sm:pl-14">
            <MaskingTapeSvg className="w-20 h-6 absolute -top-3 left-1/2 -translate-x-1/2" />
            <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-stone-800/30 pb-3">
              <div>
                <h1 className="font-ui font-bold tracking-tight text-2xl sm:text-3xl text-stone-900">
                  {backendConfigured ? 'Online Multiplayer Room' : 'Online Room Preview'}
                </h1>
                <p className="font-hand font-medium text-sm text-stone-600">
                  {backendConfigured
                    ? 'Play live with friends using a 4-digit notebook room code.'
                    : ONLINE_PREVIEW_LABEL}
                </p>
              </div>
              <button
                type="button"
                onClick={onLeave}
                className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-sm min-h-[44px] whitespace-nowrap shrink-0"
              >
                Back
              </button>
            </div>

            {/* Non-blocking Offline Notice */}
            {!isOnline && (
              <div
                role="status"
                data-testid="offline-room-notice"
                className="mt-4 rounded-2xl border-2 border-amber-800 bg-amber-100/95 px-4 py-3 text-stone-900 shadow-[2px_2px_0_#1C1917]"
              >
                <div className="font-ui font-bold text-sm text-stone-900">
                  {OFFLINE_PLAYABILITY_NOTICE}
                </div>
                <p className="mt-0.5 font-hand text-xs text-stone-700">
                  No internet connection detected. All local matches, stamps, and Daily Challenges work 100% offline.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onStartLocalBots(commitSafeNickname(playerName), previewTopic)}
                    className="pencil-btn-ink font-ui font-bold uppercase tracking-tight px-3.5 py-2 text-xs min-h-[38px]"
                  >
                    Play Vs. Bots Offline
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartSoloSpeedRun(commitSafeNickname(playerName), previewTopic)}
                    className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-xs min-h-[38px]"
                  >
                    Start Solo Speed-Run
                  </button>
                </div>
              </div>
            )}

            {/* Honest v1.0 Backend Guard Banner */}
            {!backendConfigured && (
              <div
                data-testid="online-preview-banner"
                className="mt-4 rounded-2xl border-2 border-stone-900 bg-sky-50 px-4 py-3 text-stone-900 shadow-[2px_2px_0_#1C1917]"
              >
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 text-amber-100 font-mono text-[10.5px] font-bold uppercase tracking-wide px-2 py-0.5">
                  v1.0 Local Preview
                </div>
                <div className="mt-1.5 font-ui font-bold text-sm sm:text-base text-stone-900">
                  {ONLINE_PREVIEW_LABEL}
                </div>
                <p className="mt-1 font-ui text-xs text-stone-700 leading-snug">
                  Remote multiplayer servers are not connected in this v1.0 build, so live network calls are disabled. Pick any of the 8 curated packs below and play immediately against classmate bots or Solo Speed-Run!
                </p>
              </div>
            )}

            {/* Sanitized Display Name Input */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="online-player-name"
                  className="block font-ui text-sm sm:text-base font-bold tracking-tight text-stone-900"
                >
                  Your Display Name
                </label>
                <span className="font-mono text-xs text-stone-500">
                  {playerName.length}/{MAX_NICKNAME_LENGTH}
                </span>
              </div>
              <input
                id="online-player-name"
                type="text"
                maxLength={MAX_NICKNAME_LENGTH}
                value={playerName}
                onChange={(e) => {
                  const cleanTyping = e.target.value
                    .replace(/[^a-zA-Z0-9 ]/g, '')
                    .slice(0, MAX_NICKNAME_LENGTH);
                  setPlayerName(cleanTyping);
                  setNameFlagNotice(null);
                }}
                onBlur={() => {
                  commitSafeNickname(playerName);
                }}
                placeholder={DEFAULT_SAFE_NICKNAME}
                className="mt-1 w-full rounded-xl bg-white border-2 border-stone-900 px-3.5 py-2.5 font-hand font-semibold text-base text-stone-900 min-h-[44px]"
              />
              <p className="mt-1 font-ui text-[11px] text-stone-600">
                Letters, numbers &amp; spaces only (max {MAX_NICKNAME_LENGTH} chars). Preset doodle reactions only — no free-text chat.
              </p>
              {nameFlagNotice && (
                <p
                  role="status"
                  data-testid="nickname-flag-notice"
                  className="mt-1 font-ui text-xs font-bold text-amber-800"
                >
                  {nameFlagNotice}
                </p>
              )}
            </div>

            {/* 8 Curated Built-In Packs Only (No Custom User Topics in Online Room) */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-ui text-xs sm:text-sm font-bold text-stone-800">
                  Curated Room Topic: <span className="text-stone-900">{previewTopic.title}</span>
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase text-stone-500">
                  8 Curated Packs Only
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_TOPICS.map((t) => {
                  const active = previewTopic.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewTopic(t)}
                      className={`rounded-xl font-ui px-2.5 py-1.5 text-xs font-semibold tracking-tight border-2 border-stone-900 min-h-[36px] whitespace-nowrap ${
                        active
                          ? 'bg-stone-900 text-amber-50'
                          : 'bg-white text-stone-900 hover:bg-amber-50'
                      }`}
                    >
                      {t.title}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 font-ui text-[11px] text-stone-600">
                Custom topics stay strictly on your device in Vs. Bots &amp; Solo Speed-Run.
              </p>
            </div>

            {error && canConnectLive && (
              <div
                role="alert"
                className="mt-4 rounded-xl border-2 border-red-700 bg-red-50 px-3.5 py-2.5 text-sm font-bold text-red-800"
              >
                {error}
              </div>
            )}

            {/* Room Actions: Live Remote Cards vs Honest Local Preview Cards */}
            {backendConfigured ? (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Create Room Card */}
                <div className="sticky-note p-4 flex flex-col justify-between">
                  <div>
                    <h2 className="font-ui font-bold tracking-tight text-lg sm:text-xl text-stone-900">
                      Host a Table
                    </h2>
                    <p className="mt-1 font-ui text-xs sm:text-sm text-stone-700">
                      Generates a 4-digit room code using one of the 8 curated packs. Fill empty seats with bots anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={status === 'connecting' || !canConnectLive}
                    onClick={() => {
                      const safeName = commitSafeNickname(playerName);
                      onCreateRoom(safeName, {
                        topic: resolveOnlineSafeTopic(previewTopic),
                        passingMode: 'classic',
                        totalRounds: 3,
                        fillWithBots: true,
                      });
                    }}
                    className="pencil-btn-ink font-ui font-bold uppercase tracking-tight mt-4 w-full py-2.5 px-4 text-base min-h-[46px] disabled:opacity-55"
                  >
                    {!isOnline
                      ? 'Offline — Use Bots'
                      : status === 'connecting'
                        ? 'Opening Room...'
                        : 'Create Room'}
                  </button>
                </div>

                {/* Join Room Card */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!canConnectLive) return;
                    const safeName = commitSafeNickname(playerName);
                    onJoinRoom(joinCode, safeName);
                  }}
                  className="sticky-note-blue p-4 flex flex-col justify-between"
                >
                  <div>
                    <h2 className="font-ui font-bold tracking-tight text-lg sm:text-xl text-stone-900">
                      Join by Code
                    </h2>
                    <label
                      htmlFor="join-room-code"
                      className="block mt-1 font-ui text-xs sm:text-sm text-stone-700"
                    >
                      Enter 4-digit room code from your friend:
                    </label>
                    <input
                      id="join-room-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      disabled={!canConnectLive}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4829"
                      className="mt-2 w-full rounded-xl bg-white border-2 border-stone-900 px-3 py-2 text-center font-mono font-bold text-2xl tracking-[0.35em] text-stone-900 min-h-[46px] disabled:opacity-55"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={status === 'connecting' || !canConnectLive}
                    className="pencil-btn font-ui font-bold uppercase tracking-tight mt-4 w-full py-2.5 px-4 text-base min-h-[46px] disabled:opacity-55"
                  >
                    {!isOnline ? 'Offline' : 'Join Room'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sticky-note p-4 flex flex-col justify-between">
                  <div>
                    <h2 className="font-ui font-bold tracking-tight text-lg sm:text-xl text-stone-900">
                      Local Table vs. Bots
                    </h2>
                    <p className="mt-1 font-ui text-xs sm:text-sm text-stone-700">
                      Play <strong>{previewTopic.title}</strong> right now as{' '}
                      <strong>{sanitizePlayerNickname(playerName).nickname}</strong> against Priya, Golu &amp; Amit — zero internet needed.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="online-preview-play-bots"
                    onClick={() => onStartLocalBots(commitSafeNickname(playerName), previewTopic)}
                    className="pencil-btn-ink font-ui font-bold uppercase tracking-tight mt-4 w-full py-2.5 px-4 text-sm sm:text-base min-h-[46px]"
                  >
                    Play Local Table Now
                  </button>
                </div>

                <div className="sticky-note-blue p-4 flex flex-col justify-between">
                  <div>
                    <h2 className="font-ui font-bold tracking-tight text-lg sm:text-xl text-stone-900">
                      Online Servers (v1.1)
                    </h2>
                    <p className="mt-1 font-ui text-xs sm:text-sm text-stone-700">
                      4-digit live room codes will unlock once remote servers launch in v1.1. Try a 5-round Solo Speed-Run in the meantime!
                    </p>
                  </div>
                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      disabled
                      data-testid="online-v11-disabled-btn"
                      className="pencil-btn font-ui font-bold uppercase tracking-tight w-full py-2 px-3 text-xs min-h-[40px] opacity-55 cursor-not-allowed"
                    >
                      Live Rooms Launching in v1.1
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSoloSpeedRun(commitSafeNickname(playerName), previewTopic)}
                      className="pencil-btn font-ui font-bold tracking-tight w-full py-2 px-3 text-xs sm:text-sm min-h-[40px]"
                    >
                      Start Solo Speed-Run
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 pt-3 border-t border-blue-200/80 flex flex-wrap items-center justify-between gap-2">
              <DeskThemeControls
                theme={deskTheme}
                onSelectTheme={onSelectDeskTheme}
                reducedMotion={reducedMotion}
                onToggleReducedMotion={onToggleReducedMotion}
                compact
              />
              <a
                href="/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="font-ui text-xs font-semibold text-stone-600 underline decoration-stone-400 hover:text-stone-900"
              >
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </DeskBackdrop>
    );
  }

  // Active Waiting Room Lobby (when live backend is configured & connected)
  const viewerSeat = view.seats[view.viewerSeat];
  const isHost = Boolean(viewerSeat?.isHost);
  const humanCount = view.seats.filter((s) => s.connected && !s.isBot).length;
  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Join my LOCK! (16 Parchi Thap) table! Room Code: ${view.roomCode} — Play here: ${shareUrl}`
  )}`;

  const botNames = ['Golu', 'Priya', 'Amit'];

  return (
    <DeskBackdrop theme={deskTheme} reducedMotion={reducedMotion} className="py-6">
      <div className="w-full max-w-4xl mx-auto p-3 sm:p-5">
        <div className="notebook-paper rounded-2xl relative border-[3px] border-stone-900 shadow-[6px_6px_0_#1C1917] p-4 sm:p-6 pl-9 sm:pl-14">
          <PaperClipSvg className="w-6 h-10 absolute -top-4 right-8 pointer-events-none" />

          {/* Lobby Header & 4-Digit Room Code */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-stone-800/30 pb-4">
            <div>
              <div className="font-mono text-xs font-semibold uppercase tracking-wide text-stone-600">
                Online Room Lobby · {humanCount}/4 Humans Joined
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <div className="sticky-note rounded-xl px-4 py-1.5 inline-flex items-center gap-2">
                  <span className="font-ui text-xs font-bold uppercase text-stone-600">Code</span>
                  <span
                    data-testid="room-code-display"
                    className="font-mono font-bold text-2xl sm:text-3xl tracking-[0.22em] text-stone-900"
                  >
                    {view.roomCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(view.roomCode!)}
                  className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-sm min-h-[44px] whitespace-nowrap"
                >
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-sm min-h-[44px] inline-flex items-center text-emerald-900 bg-emerald-100/80 whitespace-nowrap"
                >
                  Share Invite
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={onLeave}
              className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-sm min-h-[44px] whitespace-nowrap"
            >
              Leave Room
            </button>
          </div>

          {!isOnline && (
            <div
              role="status"
              data-testid="offline-room-notice"
              className="mt-3 rounded-xl border-2 border-amber-800 bg-amber-100 px-3.5 py-2 text-xs sm:text-sm font-bold text-stone-900"
            >
              {OFFLINE_PLAYABILITY_NOTICE}
            </div>
          )}

          {(error || tooltipMsg) && (
            <div
              role="alert"
              className="mt-3 rounded-xl border-2 border-red-700 bg-red-50 px-3.5 py-2 text-sm font-bold text-red-800"
            >
              {error || tooltipMsg}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Seated Players (4 Polaroids) */}
            <div className="md:col-span-5 space-y-3">
              <h2 className="font-ui font-bold uppercase tracking-tight text-lg sm:text-xl text-stone-900">
                Desk Seats
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {(() => {
                  let openBotIdx = 0;
                  return view.seats.map((seat) => {
                    const isOccupied = seat.connected;
                    const willFillBot = !isOccupied && view.fillWithBots;
                    const botSlot = !isOccupied ? openBotIdx++ : 0;
                    const previewBotName = botNames[botSlot % botNames.length];
                    const previewBotAvatar = (['golu', 'priya', 'amit'][botSlot % 3] as 'golu' | 'priya' | 'amit');
                    const canKickGuest =
                      isHost && isOccupied && !seat.isHost && seat.seatIndex !== view.viewerSeat;
                    return (
                      <div
                        key={seat.seatIndex}
                        className={`rounded-xl border-2 border-stone-900 p-2.5 bg-white shadow-[2px_2px_0_#1C1917] flex items-center justify-between gap-2 ${
                          !isOccupied && !willFillBot ? 'opacity-65 border-dashed' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AvatarSketchSvg
                            avatarKey={isOccupied ? seat.avatarKey : willFillBot ? previewBotAvatar : 'guest1'}
                            className="w-10 h-10 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-hand font-bold text-sm text-stone-900 truncate">
                              {isOccupied
                                ? seat.name
                                : willFillBot
                                  ? `${previewBotName} (Bot)`
                                  : 'Open Seat'}
                            </div>
                            <div className="text-xs text-stone-600">
                              {seat.isHost
                                ? 'Host'
                                : isOccupied
                                  ? seat.seatIndex === view.viewerSeat
                                    ? 'You'
                                    : 'Player'
                                  : willFillBot
                                    ? 'Auto-fill Bot'
                                    : 'Waiting...'}
                            </div>
                          </div>
                        </div>
                        {canKickGuest && (
                          <button
                            type="button"
                            onClick={() => onKickPlayer(seat.seatIndex)}
                            aria-label={`Kick ${seat.name}`}
                            className="rounded-lg border-2 border-red-700 bg-red-50 hover:bg-red-100 text-red-800 font-bold text-xs px-2 py-1 min-h-[32px] shrink-0"
                          >
                            Kick
                          </button>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Room Match Settings (Host Controls — Strictly 8 Curated Built-In Packs Only) */}
            <div className="md:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-ui font-bold uppercase tracking-tight text-lg sm:text-xl text-stone-900">
                  Match Rules
                </h2>
                {!isHost && (
                  <span className="font-ui text-xs font-semibold text-stone-600">
                    Host controls settings
                  </span>
                )}
              </div>

              {/* Topic Picker — Curated Built-In Packs Only */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="font-ui text-sm font-bold text-stone-700">
                    Topic: <span className="text-stone-900">{view.topic.title}</span>
                  </div>
                  <span className="font-mono text-[10px] font-semibold uppercase text-stone-500">
                    Curated Packs Only
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STARTER_TOPICS.map((t) => {
                    const active = view.topic.id === t.id && !view.topic.isCustom;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ topic: t })}
                        className={`rounded-xl font-ui px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-tight border-2 border-stone-900 min-h-[40px] whitespace-nowrap ${
                          active ? 'bg-stone-900 text-amber-50' : 'bg-white text-stone-900 hover:bg-amber-50'
                        } disabled:opacity-60`}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 font-ui text-[11px] text-stone-600">
                  Online rooms use the 8 curated packs &amp; preset emoji reactions only (custom topics are local-only; free-text chat is disabled).
                </p>
              </div>

              {/* Passing Style & Match Length */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="font-ui text-sm font-bold tracking-tight text-stone-700 mb-1">
                    Passing Style
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['classic', 'rush'] as PassingMode[]).map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ passingMode: pm })}
                        className={`rounded-xl font-ui px-2.5 py-2 text-xs sm:text-sm font-bold tracking-tight border-2 border-stone-900 min-h-[42px] whitespace-nowrap ${
                          view.passingMode === pm
                            ? 'bg-stone-900 text-white'
                            : 'bg-white text-stone-900'
                        } disabled:opacity-60`}
                      >
                        {pm === 'classic' ? 'Classic Relay' : '2.0s Rush'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-ui text-sm font-bold tracking-tight text-stone-700 mb-1">
                    Match Length
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([3, 5] as const).map((rounds) => (
                      <button
                        key={rounds}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ totalRounds: rounds })}
                        className={`rounded-xl font-mono px-2.5 py-2 text-xs sm:text-sm font-semibold border-2 border-stone-900 min-h-[42px] whitespace-nowrap ${
                          view.totalRounds === rounds
                            ? 'bg-stone-900 text-white'
                            : 'bg-white text-stone-900'
                        } disabled:opacity-60`}
                      >
                        {rounds} Rounds
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Fill Empty Seats with Bots Toggle */}
              <div className="rounded-2xl flex items-center justify-between gap-3 border-2 border-stone-900 bg-amber-50/70 px-3.5 py-2.5">
                <div>
                  <div className="font-ui font-bold tracking-tight text-sm sm:text-base text-stone-900">
                    Fill Empty Seats with Bots
                  </div>
                  <div className="font-ui text-xs text-stone-600">
                    Start right away with 1–3 friends; bots fill remaining desks fairly.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={view.fillWithBots}
                  aria-label="Fill Empty Seats with Bots"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ fillWithBots: !view.fillWithBots })}
                  className={`rounded-xl font-mono font-bold px-3.5 py-1.5 text-xs sm:text-sm border-2 border-stone-900 min-h-[40px] min-w-[68px] whitespace-nowrap shrink-0 ${
                    view.fillWithBots ? 'bg-emerald-600 text-white' : 'bg-white text-stone-700'
                  } disabled:opacity-60`}
                >
                  {view.fillWithBots ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Start Button */}
              <div className="pt-1 flex justify-end">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartMatch}
                    className="pencil-btn-ink font-ui font-bold uppercase tracking-tight w-full sm:w-auto px-7 py-3 text-base sm:text-lg min-h-[48px]"
                  >
                    Deal Chits &amp; Start!
                  </button>
                ) : (
                  <div className="font-hand text-base font-semibold text-stone-700 py-2">
                    Waiting for Host to deal the chits...
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-blue-200/80 flex flex-wrap items-center justify-between gap-2">
            <DeskThemeControls
              theme={deskTheme}
              onSelectTheme={onSelectDeskTheme}
              reducedMotion={reducedMotion}
              onToggleReducedMotion={onToggleReducedMotion}
              compact
            />
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-ui text-xs font-semibold text-stone-600 underline decoration-stone-400 hover:text-stone-900"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </DeskBackdrop>
  );
}
