import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { Chit } from '../game/types';
import type { DeskTheme } from '../utils/themeStorage';
import { CardArtworkVisual } from './CardArtworkImg';

interface ChitCardProps {
  chit: Chit;
  index: number;
  total: number;
  matchCount: number;
  isBlocked: boolean;
  isQueued: boolean;
  isInteractive: boolean;
  isMatchingGroup: boolean;
  isJustReceived: boolean;
  isNewlyArrived?: boolean;
  deskTheme?: DeskTheme;
  reducedMotion?: boolean;
  onSelect: (chitId: string) => void;
}

const SWIPE_UP_THRESHOLD_PX = 45;
const FOUR_CARD_FAN = [-5, -1.5, 1.5, 5] as const;

export function ChitCard({
  chit,
  index,
  total,
  matchCount,
  isBlocked,
  isQueued,
  isInteractive,
  isMatchingGroup,
  isJustReceived,
  isNewlyArrived = false,
  deskTheme = 'classic',
  reducedMotion = false,
  onSelect,
}: ChitCardProps) {
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);
  const swipedRef = useRef(false);

  // Soft tactile fan rotation (-5deg, -1.5deg, +1.5deg, +5deg for 4-card hand)
  const mid = (total - 1) / 2;
  const offset = index - mid;
  const fanDeg =
    total === 4
      ? FOUR_CARD_FAN[index] ?? 0
      : offset * 2.4;
  const fanY = Math.abs(offset) * 4;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isInteractive) return;
    dragStartYRef.current = e.clientY;
    swipedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isInteractive || dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    if (dy < 0) {
      setDragOffsetY(Math.max(-64, dy));
    } else {
      setDragOffsetY(0);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    setDragOffsetY(0);

    // Swipe-up flick (> 45px upward) triggers pass/queue immediately
    if (dy <= -SWIPE_UP_THRESHOLD_PX && isInteractive) {
      swipedRef.current = true;
      onSelect(chit.id);
    }
  };

  const handlePointerCancel = () => {
    dragStartYRef.current = null;
    setDragOffsetY(0);
  };

  const handleClick = () => {
    if (swipedRef.current) {
      swipedRef.current = false;
      return;
    }
    onSelect(chit.id);
  };

  const targetY =
    dragOffsetY !== 0
      ? (isQueued ? -16 : 0) + dragOffsetY
      : isQueued
        ? -16
        : fanY;

  const targetRotate = dragOffsetY < -10 || isQueued ? 0 : fanDeg;
  const targetScale = dragOffsetY !== 0 ? 1.04 : 1;

  const badgeColors =
    matchCount >= 4
      ? 'bg-emerald-600 text-white border-emerald-900'
      : matchCount === 3
        ? 'bg-amber-400 text-stone-950 border-stone-900'
        : 'bg-amber-200 text-stone-900 border-amber-700';

  const matchGlowClass =
    matchCount >= 4
      ? 'ring-2 ring-emerald-500 border-emerald-700 bg-emerald-50/40'
      : matchCount === 3
        ? 'ring-2 ring-amber-400 chit-match-glow-3'
        : matchCount === 2
          ? 'ring-2 ring-amber-400 chit-match-glow-2'
          : isMatchingGroup
            ? 'border-amber-700 bg-amber-50/40'
            : '';

  const showNewBadge = isNewlyArrived || isJustReceived;

  return (
    <motion.button
      type="button"
      data-testid={`chit-card-${index}`}
      data-chit-id={chit.id}
      data-match-count={matchCount}
      data-new-card={showNewBadge ? 'true' : 'false'}
      initial={
        reducedMotion
          ? false
          : isNewlyArrived
            ? { x: -24, y: fanY - 12, opacity: 0.45, scale: 0.9, rotate: fanDeg - 4 }
            : false
      }
      animate={{
        x: 0,
        y: targetY,
        rotate: targetRotate,
        scale: targetScale,
        opacity: isInteractive && isBlocked ? 0.8 : 1,
      }}
      whileHover={
        !reducedMotion && isInteractive && !isBlocked && dragOffsetY === 0
          ? { y: targetY - 12, rotate: 0, scale: 1.03, zIndex: 20 }
          : undefined
      }
      whileTap={
        !reducedMotion && isInteractive && !isBlocked ? { scale: 0.94 } : undefined
      }
      transition={
        reducedMotion || dragOffsetY !== 0
          ? { duration: 0 }
          : { type: 'spring', stiffness: 460, damping: 28, mass: 0.7 }
      }
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerCancel}
      disabled={!isInteractive}
      aria-label={`${chit.label} chit${matchCount >= 2 ? ` (${matchCount} of a kind)` : ''}${isQueued ? ' (queued to pass)' : ''}${isBlocked ? ' (pass-back guarded)' : ''}`}
      style={{ touchAction: 'none' }}
      className={`chit-paper chit-dog-ear relative flex flex-col items-center justify-between ${
        total >= 5
          ? 'w-[66px] h-[100px] sm:w-[92px] sm:h-[124px] md:w-[100px] md:h-[132px]'
          : 'w-[78px] h-[108px] sm:w-[94px] sm:h-[126px] md:w-[104px] md:h-[136px]'
      } rounded-xl p-1.5 sm:p-2 select-none shrink-0 ${
        isInteractive && !isBlocked
          ? 'cursor-pointer'
          : isInteractive && isBlocked
            ? 'cursor-not-allowed'
            : 'cursor-default'
      } ${isQueued ? 'ring-3 ring-blue-600 z-20' : ''} ${
        isNewlyArrived ? 'ring-2 ring-rose-500/80' : ''
      } ${matchGlowClass}`}
    >
      {/* Top corner monospace index (01-04), status, and x2/x3/x4 match count badge */}
      <div className="w-full flex items-center justify-between text-[10px] leading-none text-stone-500 pr-2">
        <span className="font-mono font-semibold">{String(index + 1).padStart(2, '0')}</span>
        <div className="flex items-center gap-1">
          {matchCount >= 2 && (
            <span
              className={`rounded-full font-mono font-bold text-[10px] leading-none px-1.5 py-0.5 border ${badgeColors}`}
              aria-hidden="true"
            >
              x{matchCount}
            </span>
          )}
          {isQueued ? (
            <span className="font-mono font-bold text-[9px] text-blue-700">PASS</span>
          ) : showNewBadge ? (
            <span
              data-testid={`chit-new-badge-${index}`}
              className="rounded-full bg-rose-600 text-white font-mono font-bold text-[8.5px] leading-none px-1.5 py-0.5 shadow-2xs"
            >
              NEW
            </span>
          ) : null}
        </div>
      </div>

      {/* Centered Watercolor Illustration PNG (with lazy paper shimmer) or SVG splash */}
      <div className="flex-1 flex items-center justify-center my-0.5">
        <CardArtworkVisual
          item={chit}
          deskTheme={deskTheme}
          sizeClass={
            total >= 5
              ? 'w-12 h-12 sm:w-[66px] sm:h-[66px]'
              : 'w-[54px] h-[54px] sm:w-[72px] sm:h-[72px]'
          }
          fallbackSizeClass={
            total >= 5
              ? 'w-11 h-11 sm:w-[62px] sm:h-[62px]'
              : 'w-[52px] h-[52px] sm:w-[68px] sm:h-[68px]'
          }
        />
      </div>

      {/* Item Label in Shantell Sans */}
      <div
        className="w-full text-center font-hand font-semibold text-[11px] sm:text-[13px] leading-tight truncate px-0.5"
        style={{ color: '#1C1917' }}
      >
        {chit.label}
      </div>

      {/* Subtle swipe-up cue when dragging */}
      {dragOffsetY <= -SWIPE_UP_THRESHOLD_PX && (
        <span
          className="rounded-full absolute -top-5 left-1/2 -translate-x-1/2 bg-blue-700 text-white font-mono font-bold text-[9px] px-2 py-0.5 whitespace-nowrap shadow-xs"
          aria-hidden="true"
        >
          RELEASE TO PASS ↑
        </span>
      )}

      {/* Subtle pencil guard strike indicator when pass-back blocked */}
      {isBlocked && isInteractive && (
        <span
          className="rounded-full absolute -top-2.5 left-1/2 -translate-x-1/2 bg-amber-100 border border-stone-800 px-2 py-0.5 font-mono font-semibold text-[9px] leading-none text-stone-800 whitespace-nowrap shadow-xs"
          aria-hidden="true"
        >
          Hold 1 turn
        </span>
      )}
    </motion.button>
  );
}
