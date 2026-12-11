import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { computeSoCloseInsight } from '../game/engine';
import { formatDurationMs } from '../game/soloStorage';
import type { ClientGameView, SoloPersonalBests } from '../game/types';
import { shareOrDownloadScoreCard } from '../utils/scoreCardCanvas';
import type { DeskTheme, PlayerProfile } from '../utils/themeStorage';
import { CardArtworkVisual } from './CardArtworkImg';
import { MaskingTapeSvg } from './Doodles';
import {
  RoughHighlight,
  fireChampionConfetti,
  fireRoundWinConfetti,
} from './SketchEffects';

interface RoundRevealModalProps {
  view: ClientGameView;
  isHost: boolean;
  soloBests: SoloPersonalBests;
  deskTheme: DeskTheme;
  reducedMotion: boolean;
  playerProfile?: PlayerProfile;
  playerLevel?: number;
  winStreak?: number;
  onNextRound: () => void;
  onRematch: () => void;
  onNextTopic?: () => void;
  onExit: () => void;
}

export function RoundRevealModal({
  view,
  isHost,
  soloBests,
  deskTheme,
  reducedMotion,
  playerProfile = { avatarId: 'you', benchTitle: 'Backbencher' },
  playerLevel = 1,
  winStreak = 0,
  onNextRound,
  onRematch,
  onNextTopic,
  onExit,
}: RoundRevealModalProps) {
  const [shareStatus, setShareStatus] = useState<'idle' | 'working' | 'shared' | 'downloaded'>(
    'idle'
  );

  const summary = view.roundSummary;
  const isVisible = Boolean(
    summary && (view.phase === 'round_end' || view.phase === 'match_end')
  );
  const isMatchOver = view.phase === 'match_end';

  // Reset share button status whenever a new round/match summary opens
  useEffect(() => {
    setShareStatus('idle');
  }, [isVisible, summary?.roundNumber, view.phase]);

  // Fire theme-cohesive canvas-confetti bursts on win (strictly disabled when Reduced Motion is active)
  useEffect(() => {
    if (!isVisible || !summary || reducedMotion) return;
    if (isMatchOver) {
      fireChampionConfetti(deskTheme, reducedMotion);
    } else if (summary.winnerSeat === view.viewerSeat) {
      fireRoundWinConfetti(deskTheme, reducedMotion);
    }
  }, [
    isVisible,
    isMatchOver,
    summary?.roundNumber,
    summary?.winnerSeat,
    view.viewerSeat,
    deskTheme,
    reducedMotion,
  ]);

  if (!isVisible || !summary) {
    return null;
  }

  const sortedOverall = [...view.seats].sort((a, b) => b.score - a.score);
  const matchChampion = sortedOverall[0];

  const fastestHandsSeat = [...view.seats]
    .filter((s) => s.fastestSlapMs !== null)
    .sort((a, b) => (a.fastestSlapMs ?? 99999) - (b.fastestSlapMs ?? 99999))[0];

  const masterBlufferSeat = [...view.seats]
    .filter((s) => s.bluffsLanded > 0)
    .sort((a, b) => b.bluffsLanded - a.bluffsLanded)[0];

  const soloFastestRound =
    view.soloRoundTimesMs.length > 0 ? Math.min(...view.soloRoundTimesMs) : null;

  const soCloseInsight = computeSoCloseInsight(view);

  const highlightColor =
    deskTheme === 'midnight'
      ? '#FDE68A'
      : deskTheme === 'chalkboard'
        ? '#BBF7D0'
        : '#FEF08A';

  const handleShareScoreCard = async () => {
    if (shareStatus === 'working') return;
    setShareStatus('working');
    const result = await shareOrDownloadScoreCard({
      view,
      playerProfile,
      playerLevel,
      winStreak,
    });
    if (result === 'shared') {
      setShareStatus('shared');
    } else if (result === 'downloaded') {
      setShareStatus('downloaded');
    } else {
      setShareStatus('idle');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="round-reveal-title"
    >
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={
          reducedMotion
            ? { duration: 0.12 }
            : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
        }
        className="notebook-paper rounded-2xl smooth-touch-scroll relative w-full max-w-xl border-[3px] border-stone-900 shadow-[7px_7px_0_#1C1917] p-5 sm:p-6 pl-9 sm:pl-14 max-h-[92dvh] overflow-y-auto"
      >
        <MaskingTapeSvg className="w-24 h-6 absolute -top-3 left-1/2 -translate-x-1/2" />

        {/* Header */}
        <div className="border-b-2 border-dashed border-stone-800/30 pb-3">
          <div className="font-mono text-xs font-semibold uppercase tracking-wide text-stone-600">
            {isMatchOver
              ? view.mode === 'solo'
                ? 'Solo 5-Round Speed-Run Complete'
                : `Final Match Results · ${view.totalRounds} Rounds`
              : `Round ${summary.roundNumber} of ${view.totalRounds} Reveal`}
          </div>
          <h2 id="round-reveal-title" className="font-display text-2xl sm:text-3xl text-stone-900 mt-0.5">
            {isMatchOver ? (
              view.mode === 'solo' ? (
                <>
                  Run Time:{' '}
                  <RoughHighlight
                    type="highlight"
                    color={highlightColor}
                    reducedMotion={reducedMotion}
                  >
                    <span className="font-mono">{formatDurationMs(view.soloTotalMs)}</span>
                  </RoughHighlight>
                </>
              ) : (
                <>
                  <RoughHighlight
                    type="highlight"
                    color={highlightColor}
                    reducedMotion={reducedMotion}
                  >
                    {matchChampion.name}
                  </RoughHighlight>{' '}
                  Wins the Notebook!
                </>
              )
            ) : (
              <>
                {summary.winnerName} Locked{' '}
                <RoughHighlight
                  type="underline"
                  color="#DC2626"
                  reducedMotion={reducedMotion}
                >
                  4× {summary.winningItemLabel}!
                </RoughHighlight>
              </>
            )}
          </h2>

          {/* Concrete "So Close!" Loss Insight Line */}
          {soCloseInsight && (
            <div
              data-testid="so-close-insight"
              className="mt-2.5 rounded-xl border-2 border-amber-800/60 bg-amber-100/90 px-3 py-1.5 font-hand font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-2 shadow-2xs"
            >
              <span className="rounded-md bg-red-700 text-white font-mono font-bold text-[10px] uppercase px-1.5 py-0.5 shrink-0">
                So Close!
              </span>
              <span>{soCloseInsight}</span>
            </div>
          )}
        </div>

        {/* Transparent Winner 4-Chit Face-Up Verification */}
        <div className="mt-4">
          <div className="font-ui text-xs font-bold uppercase tracking-tight text-stone-600 mb-2">
            Verified Winning Hand ({summary.winnerName})
          </div>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {summary.winnerChits.map((chit, idx) => (
              <div
                key={chit.id}
                style={{ transform: `rotate(${(idx - 1.5) * 3}deg)` }}
                className="chit-paper chit-dog-ear rounded-xl flex flex-col items-center justify-center p-2 sm:p-2.5 text-center"
              >
                <CardArtworkVisual
                  item={chit}
                  deskTheme={deskTheme}
                  sizeClass="w-11 h-11 sm:w-14 sm:h-14"
                  fallbackSizeClass="w-11 h-11 sm:w-14 sm:h-14"
                />
                <span className="mt-1 font-hand font-semibold text-[11px] sm:text-xs text-stone-900 truncate w-full">
                  {chit.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Match End Awards (Champion / Fastest Hands / Master Bluffer) */}
        {isMatchOver && view.mode !== 'solo' && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5" aria-label="Match Awards">
            <div className="sticky-note p-3 text-center">
              <div className="font-ui text-[11px] font-bold uppercase tracking-tight text-amber-900">
                Champion
              </div>
              <div className="font-hand font-bold text-base sm:text-lg text-stone-900 truncate mt-0.5">
                {matchChampion.name}
              </div>
              <div className="font-mono text-xs text-stone-700">
                {matchChampion.score} pts · {matchChampion.roundsWon} rd{matchChampion.roundsWon === 1 ? '' : 's'} won
              </div>
            </div>

            <div className="sticky-note-blue p-3 text-center">
              <div className="font-ui text-[11px] font-bold uppercase tracking-tight text-blue-900">
                Fastest Hands
              </div>
              <div className="font-hand font-bold text-base sm:text-lg text-stone-900 truncate mt-0.5">
                {fastestHandsSeat ? fastestHandsSeat.name : '—'}
              </div>
              <div className="font-mono text-xs text-stone-700">
                {fastestHandsSeat && fastestHandsSeat.fastestSlapMs !== null
                  ? `+${fastestHandsSeat.fastestSlapMs}ms best slap`
                  : 'No slap recorded'}
              </div>
            </div>

            <div className="sticky-note-pink p-3 text-center">
              <div className="font-ui text-[11px] font-bold uppercase tracking-tight text-rose-900">
                Master Bluffer
              </div>
              <div className="font-hand font-bold text-base sm:text-lg text-stone-900 truncate mt-0.5">
                {masterBlufferSeat ? masterBlufferSeat.name : 'No Bluffs'}
              </div>
              <div className="font-mono text-xs text-stone-700">
                {masterBlufferSeat
                  ? `${masterBlufferSeat.bluffsLanded} rival${masterBlufferSeat.bluffsLanded === 1 ? '' : 's'} baited`
                  : 'Clean table!'}
              </div>
            </div>
          </div>
        )}

        {/* Solo Speed-Run Mastery Breakdown */}
        {view.mode === 'solo' && isMatchOver && (
          <div className="mt-4 sticky-note p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div>
              <div className="font-ui text-xs text-stone-600">Total Run</div>
              <div className="font-mono font-bold text-base sm:text-lg text-stone-900">
                {formatDurationMs(view.soloTotalMs)}
              </div>
            </div>
            <div>
              <div className="font-ui text-xs text-stone-600">Fastest Round</div>
              <div className="font-mono font-bold text-base sm:text-lg text-stone-900">
                {formatDurationMs(soloFastestRound)}
              </div>
            </div>
            <div>
              <div className="font-ui text-xs text-stone-600">False Locks</div>
              <div
                className={`font-mono font-bold text-base sm:text-lg ${
                  view.soloFalseLocks === 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {view.soloFalseLocks}
              </div>
            </div>
            <div>
              <div className="font-ui text-xs text-stone-600">Best Clean Run</div>
              <div className="font-mono font-bold text-base sm:text-lg text-blue-700">
                {formatDurationMs(soloBests.bestTotalMs)}
              </div>
            </div>
          </div>
        )}

        {/* Ranked Reaction Table */}
        <div className="mt-4">
          <div className="font-ui text-xs font-bold uppercase tracking-tight text-stone-600 mb-1.5">
            Slap Rankings &amp; Match Scores
          </div>
          <div className="rounded-xl overflow-hidden border-2 border-stone-900 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-stone-900 bg-amber-50/80 text-stone-700 font-ui">
                    <th className="py-1.5 px-2.5 font-bold">#</th>
                    <th className="py-1.5 px-2.5 font-bold">Player</th>
                    <th className="py-1.5 px-2.5 font-bold text-right">Slap Time</th>
                    <th className="py-1.5 px-2.5 font-bold text-right">Round</th>
                    <th className="py-1.5 px-2.5 font-bold text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rankings.map((row) => {
                    const isViewer = row.seatIndex === view.viewerSeat;
                    return (
                      <tr
                        key={row.seatIndex}
                        className={`border-b border-stone-200 last:border-b-0 ${
                          isViewer ? 'bg-blue-50/70 font-bold' : ''
                        }`}
                      >
                        <td className="py-2 px-2.5 font-mono font-bold text-stone-800">
                          {row.rank}
                        </td>
                        <td className="py-2 px-2.5 font-hand font-semibold text-stone-900">
                          {row.name}
                          {isViewer && row.name.toLowerCase() !== 'you' ? ' (You)' : ''}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono text-stone-700">
                          {row.rank === 1 ? 'LOCKED!' : `+${row.reactionMs}ms`}
                        </td>
                        <td
                          className={`py-2 px-2.5 text-right font-mono font-bold ${
                            row.roundPoints >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {row.roundPoints >= 0 ? `+${row.roundPoints}` : row.roundPoints}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-stone-900">
                          {row.totalScore}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer Actions: Instant Rematch / Next Topic / Share Rough-Copy Score Card */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t-2 border-dashed border-stone-800/30">
          <button
            type="button"
            onClick={onExit}
            className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-xs sm:text-sm min-h-[42px] whitespace-nowrap"
          >
            Back to Title
          </button>

          {isMatchOver ? (
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {/* 1-Tap Rough-Copy Score Card Share / Download Button */}
              <button
                type="button"
                data-testid="share-scorecard-btn"
                onClick={handleShareScoreCard}
                className="notebook-tap-card rounded-xl border-2 border-stone-900 bg-emerald-100 hover:bg-emerald-200 px-3.5 py-2 text-xs sm:text-sm font-ui font-bold text-emerald-950 min-h-[42px] shadow-[2px_2px_0_#1C1917] whitespace-nowrap"
              >
                {shareStatus === 'working'
                  ? 'Stamping Card...'
                  : shareStatus === 'shared'
                    ? '✓ Shared Card!'
                    : shareStatus === 'downloaded'
                      ? '✓ Saved PNG!'
                      : '📤 Share Score Card'}
              </button>

              {/* Next Topic Shuffle Button (Local Modes) */}
              {onNextTopic && view.mode !== 'online' && (
                <button
                  type="button"
                  data-testid="next-topic-btn"
                  onClick={onNextTopic}
                  className="pencil-btn font-ui font-bold tracking-tight px-3.5 py-2 text-xs sm:text-sm min-h-[42px] whitespace-nowrap"
                >
                  🔀 Next Topic
                </button>
              )}

              {isHost || view.mode !== 'online' ? (
                <button
                  type="button"
                  data-testid="rematch-btn"
                  data-start="true"
                  onClick={onRematch}
                  className="crimson-stamp-btn font-ui font-bold uppercase tracking-tight px-5 py-2 text-sm sm:text-base min-h-[44px] whitespace-nowrap"
                >
                  {view.mode === 'solo' ? 'New Speed-Run' : 'Play Again'}
                </button>
              ) : (
                <span className="font-hand text-sm font-semibold text-stone-600">
                  Waiting for host to start rematch...
                </span>
              )}
            </div>
          ) : isHost || view.mode !== 'online' ? (
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                data-testid="next-round-btn"
                onClick={onNextRound}
                className="pencil-btn-ink font-ui font-bold uppercase tracking-tight px-5 py-2.5 text-sm sm:text-base min-h-[44px] whitespace-nowrap"
              >
                Next Round (<span className="font-mono">{view.currentRound + 1}/{view.totalRounds}</span>)
              </button>
            </div>
          ) : (
            <span className="font-hand text-sm font-semibold text-stone-600">
              Waiting for host to deal Round {view.currentRound + 1}...
            </span>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
