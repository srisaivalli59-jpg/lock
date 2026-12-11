import React from 'react';
import type { PublicPlayerView, StampEvent } from '../game/types';
import { getBotPortraitUrl } from './cardArtwork';
import { AvatarSketchSvg, ClockwiseArrowSvg, MaskingTapeSvg } from './Doodles';

interface PlayerSeatBadgeProps {
  seat: PublicPlayerView;
  position: 'left' | 'top' | 'right';
  isActiveTurn: boolean;
  isClassicMode: boolean;
  isSlapOpen: boolean;
  stamp: StampEvent | null;
  reactionText?: string | null;
  justPassed?: boolean;
  passAnimKey?: string | null;
  reducedMotion?: boolean;
}

export function PlayerSeatBadge({
  seat,
  position,
  isActiveTurn,
  isClassicMode,
  isSlapOpen,
  stamp,
  reactionText = null,
  justPassed = false,
  passAnimKey = null,
  reducedMotion = false,
}: PlayerSeatBadgeProps) {
  const portraitUrl = getBotPortraitUrl(seat.avatarKey, seat.name);

  const showMyStamp =
    stamp !== null &&
    stamp.seatIndex === seat.seatIndex &&
    (stamp.type === 'false_lock' ||
      stamp.type === 'baited' ||
      stamp.type === 'bluff_failed' ||
      stamp.type === 'teacher_caught');

  const showBluffBonusStamp =
    stamp !== null &&
    stamp.type === 'baited' &&
    stamp.bySeatIndex === seat.seatIndex;

  const tiltClass =
    position === 'left'
      ? '-rotate-2'
      : position === 'right'
        ? 'rotate-2'
        : 'rotate-0';

  const tagStyle =
    seat.botPersona === 'speedy'
      ? 'bg-sky-100 text-sky-900 border-sky-700/45'
      : seat.botPersona === 'bluffer'
        ? 'bg-rose-100 text-rose-900 border-rose-700/45'
        : 'bg-emerald-100 text-emerald-900 border-emerald-700/45';

  return (
    <div
      data-testid={`opponent-seat-${position}`}
      className={`relative flex flex-col items-center ${tiltClass} transition-transform duration-150`}
    >
      {/* Lightweight Comic Doodle Speech Bubble Above Portrait */}
      {reactionText && (
        <div
          key={reactionText}
          data-testid={`seat-reaction-${seat.seatIndex}`}
          className={`${reducedMotion ? '' : 'doodle-bubble-pop'} absolute -top-7 left-1/2 -translate-x-1/2 z-30 pointer-events-none`}
        >
          <div className="relative rounded-full bg-[#FFFDF7] border-2 border-stone-900 px-2.5 py-0.5 font-hand font-bold text-[11px] text-stone-900 shadow-[2px_2px_0_#1C1917] whitespace-nowrap">
            {reactionText}
            <span
              className="absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#FFFDF7] border-r-2 border-b-2 border-stone-900 rotate-45"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {/* Masking tape piece pinning the classmate card to notebook paper */}
      <MaskingTapeSvg className="w-12 h-4 -mb-2 z-10 pointer-events-none" />

      {/* Compact Curved Paper Classmate Card */}
      <div
        className={`relative rounded-xl bg-[#FFFDF7] border-2 border-stone-900 px-2 sm:px-2.5 pt-1.5 pb-1.5 shadow-[3px_3px_0_rgba(28,25,23,0.75)] w-[128px] sm:w-[148px] transition-shadow ${
          isActiveTurn && isClassicMode
            ? 'ring-2 ring-amber-400 border-red-700 bg-amber-50/75 shadow-[3px_3px_0_#B91C1C,0_0_12px_rgba(250,204,21,0.5)]'
            : ''
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Circular Portrait Frame with Thin Charcoal Ring */}
          <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border-[2px] border-stone-900 bg-[#FAF6EA] shrink-0 flex items-center justify-center shadow-[1px_1px_0_rgba(28,25,23,0.3)]">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt={`${seat.name} portrait`}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover object-top select-none"
              />
            ) : (
              <AvatarSketchSvg avatarKey={seat.avatarKey} className="w-full h-full" />
            )}
          </div>

          {/* Subtle 3-of-a-Kind Classmate Tell (Sweat Drop / Nervous Tell) */}
          {seat.hasThreeOfAKindTell && !isSlapOpen && (
            <span
              data-testid={`bot-tell-${seat.seatIndex}`}
              title={`${seat.name} looks tense...`}
              aria-label={`${seat.name} nervous tell`}
              className="absolute -left-1.5 -top-1.5 z-20 rounded-full bg-sky-100 border border-stone-900 px-1 py-0.2 text-[10px] leading-none shadow-2xs pointer-events-none"
            >
              💧
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1 min-w-0">
              <span className="font-ui font-bold text-xs sm:text-sm leading-tight text-stone-900 truncate tracking-tight">
                {seat.name}
              </span>
              <span className="font-mono text-[10px] font-bold text-stone-600 leading-tight shrink-0 tabular-nums">
                {seat.score}
              </span>
            </div>
            {seat.botTag && (
              <div className="mt-0.5 flex items-center">
                <span
                  className={`rounded-full font-ui text-[9px] font-semibold px-1.5 py-[1px] border leading-tight ${tagStyle}`}
                >
                  {seat.botTag}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Turn Clockwise Arrow Doodle */}
        {isActiveTurn && isClassicMode && !isSlapOpen && (
          <div className="absolute -right-5 -top-3 pointer-events-none">
            <ClockwiseArrowSvg active className="w-7 h-7" />
          </div>
        )}

        {/* Angled Red-Ink Rubber Stamp Overlay (FALSE LOCK / BAITED / BLUFF FAILED / TEACHER) */}
        {showMyStamp && stamp && (
          <div
            key={stamp.id}
            className="animate-stamp absolute -inset-2 flex items-center justify-center pointer-events-none z-30"
          >
            <div className="rounded-lg border-[3px] border-red-600 bg-red-50/95 px-2 py-0.5 text-red-700 font-display text-xs sm:text-sm tracking-wide shadow-sm whitespace-nowrap">
              {stamp.text}
            </div>
          </div>
        )}

        {/* Angled Green-Ink +1 BLUFF BONUS! Stamp */}
        {showBluffBonusStamp && stamp && (
          <div
            key={`${stamp.id}-bonus`}
            className="animate-stamp absolute -inset-2 flex items-center justify-center pointer-events-none z-30"
          >
            <div className="rounded-lg border-[3px] border-emerald-700 bg-emerald-50/95 px-2 py-0.5 text-emerald-800 font-display text-xs sm:text-sm tracking-wide shadow-sm whitespace-nowrap">
              +1 BLUFF BONUS!
            </div>
          </div>
        )}
      </div>

      {/* 4 Miniature Face-Down Folded Paper Chits Neatly Fanned Beneath Each Bot Card */}
      <div className="mt-1 flex items-center justify-center gap-1.5">
        <div
          className="flex items-center -space-x-1"
          aria-label={`${seat.handCount} folded chits`}
        >
          {Array.from({ length: Math.max(0, seat.handCount) }).map((_, idx) => {
            const rotDeg = (idx - (seat.handCount - 1) / 2) * 6;
            const shouldDip = justPassed && !reducedMotion && idx === Math.max(0, seat.handCount - 1);
            return (
              <div
                key={shouldDip ? `${idx}-${passAnimKey}` : idx}
                className={`chit-back w-4 h-5 rounded-[4px] transition-transform ${
                  shouldDip ? 'bot-chit-dip' : ''
                }`}
                style={
                  {
                    '--mini-rot': `${rotDeg}deg`,
                    transform: `rotate(${rotDeg}deg)`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
        <span className="font-mono text-[9.5px] font-bold text-stone-700 whitespace-nowrap bg-[#FFFDF7]/85 rounded-full px-1.5 py-[1px] border border-stone-900/25 tabular-nums">
          {isSlapOpen && seat.slapTimeMs !== null
            ? seat.slapTimeMs === 0
              ? 'LOCKED!'
              : `+${seat.slapTimeMs}ms`
            : isActiveTurn && isClassicMode
              ? 'Passing'
              : !isClassicMode && seat.hasQueued
                ? 'Ready'
                : `${seat.handCount}`}
        </span>
      </div>
    </div>
  );
}
