import React, { useEffect, useRef } from 'react';
import { DESK_THEME_OPTIONS, type DeskTheme } from '../utils/themeStorage';

export type ReactiveRippleTone = 'lock' | 'bluff' | 'penalty' | 'shake';

export interface ReactiveRippleEvent {
  id: string;
  tone: ReactiveRippleTone;
}

interface DeskBackdropProps {
  theme: DeskTheme;
  reducedMotion: boolean;
  /** Subtle pulsing edge glow during the final 0.7s of Rush beats */
  rushUrgent?: boolean;
  /** Expanding ink-ripple wave on LOCK! / FAKE LOCK! / penalty / Table Shake */
  rippleEvent?: ReactiveRippleEvent | null;
  /** Quick desk-shake micro-animation on Table Shake */
  deskShake?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Layered, reactive Notebook Desk backdrop:
 * - Warm textured wooden desk / green classroom chalkboard / cozy midnight study lamp surface
 * - Slow-drifting, low-contrast hand-drawn SVG doodles (paper planes, stars, arrows, spirals)
 * - Gentle GPU-composited desktop pointer parallax (zero React re-renders)
 * - Gameplay-reactive Rush urgent edge glow, expanding ink-ripple wave, and Table Shake micro-jiggle
 */
export function DeskBackdrop({
  theme,
  reducedMotion,
  rushUrgent = false,
  rippleEvent = null,
  deskShake = false,
  className = '',
  children,
}: DeskBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Gentle pointer parallax on desktop via CSS custom properties (zero React state updates)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (reducedMotion) {
      el.style.setProperty('--parallax-x', '0px');
      el.style.setProperty('--parallax-y', '0px');
      return;
    }

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetX = Math.round(nx * -18);
      targetY = Math.round(ny * -14);
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          el.style.setProperty('--parallax-x', `${targetX}px`);
          el.style.setProperty('--parallax-y', `${targetY}px`);
        });
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const doodleStroke =
    theme === 'chalkboard'
      ? 'rgba(235, 248, 240, 0.19)'
      : theme === 'midnight'
        ? 'rgba(199, 214, 255, 0.17)'
        : 'rgba(255, 243, 214, 0.22)';

  const rippleClass =
    rippleEvent?.tone === 'penalty'
      ? 'ink-ripple-penalty'
      : rippleEvent?.tone === 'bluff'
        ? 'ink-ripple-bluff'
        : rippleEvent?.tone === 'shake'
          ? 'ink-ripple-shake'
          : 'ink-ripple-lock';

  return (
    <div
      ref={containerRef}
      data-desk-theme={theme}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-rush-urgent={rushUrgent ? 'true' : 'false'}
      className={`desk-backdrop desk-theme-${theme} relative min-h-[100dvh] w-full max-w-[100dvw] overflow-hidden ${
        deskShake && !reducedMotion ? 'animate-desk-micro-shake' : ''
      } ${className}`}
    >
      {/* Layer 1: Ambient Textured Desk Lighting Vignette */}
      <div className="desk-ambient-glow pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      {/* Layer 2: Slow-Drifting Low-Contrast Hand-Drawn Desk Doodles (GPU-composited) */}
      <div
        data-testid="desk-ambient-doodles"
        className="desk-doodle-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {/* Paper Plane (top-left) */}
        <svg
          viewBox="0 0 80 60"
          className="desk-doodle desk-drift-a absolute top-[7%] left-[3%] w-16 h-12"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 34 L72 10 L46 50 L36 35 L6 34 Z" />
          <path d="M72 10 L36 35" />
          <path d="M36 35 L34 48 L41 42" />
          <path d="M2 42 C10 46 16 42 22 44" strokeDasharray="3 4" />
        </svg>

        {/* Hand-Drawn 5-Point Star (top-right) */}
        <svg
          viewBox="0 0 64 64"
          className="desk-doodle desk-drift-b absolute top-[10%] right-[4%] w-14 h-14"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M32 6 L39 23 L57 25 L43 37 L47 55 L32 45 L17 55 L21 37 L7 25 L25 23 Z" />
        </svg>

        {/* Notebook Spiral Loop (mid-left) */}
        <svg
          viewBox="0 0 72 72"
          className="desk-doodle desk-drift-c absolute top-[46%] left-[2%] w-14 h-14"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <path d="M36 36 C36 30 44 30 44 36 C44 45 28 45 28 36 C28 23 50 23 50 36 C50 52 20 52 20 36 C20 15 58 15 58 36" />
        </svg>

        {/* Curly Clockwise Arrow (bottom-right) */}
        <svg
          viewBox="0 0 84 64"
          className="desk-doodle desk-drift-a absolute bottom-[9%] right-[3.5%] w-16 h-12"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 46 C18 18 48 16 58 30 C64 38 56 48 48 44 C42 40 48 24 72 22" strokeDasharray="4 4" />
          <path d="M64 16 L73 22 L65 29" />
        </svg>

        {/* Paper Plane 2 (bottom-left) */}
        <svg
          viewBox="0 0 80 60"
          className="desk-doodle desk-drift-b absolute bottom-[12%] left-[4%] w-14 h-11"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 18 L70 30 L24 48 L30 33 L12 18 Z" />
          <path d="M70 30 L30 33" />
        </svg>

        {/* Small Notebook Star + Spark (mid-right) */}
        <svg
          viewBox="0 0 64 64"
          className="desk-doodle desk-drift-c absolute top-[48%] right-[2.5%] w-12 h-12"
          fill="none"
          stroke={doodleStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M32 10 L35 28 L52 32 L35 36 L32 54 L29 36 L12 32 L29 28 Z" />
          <circle cx="15" cy="15" r="2.2" />
          <circle cx="50" cy="50" r="2" />
        </svg>
      </div>

      {/* Layer 3: Gameplay-Reactive Rush Final-0.7s Pulsing Edge Glow */}
      {rushUrgent && (
        <div
          data-testid="rush-urgent-glow"
          className={`pointer-events-none fixed inset-0 z-20 ${
            reducedMotion ? 'rush-urgent-edge-static' : 'rush-urgent-edge-pulse'
          }`}
          aria-hidden="true"
        />
      )}

      {/* Layer 4: Expanding Ink-Ripple Wave on LOCK! / FAKE LOCK! / Table Shake */}
      {rippleEvent && !reducedMotion && (
        <div
          key={rippleEvent.id}
          data-testid="ink-ripple-wave"
          className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <span className={`ink-ripple-ring ${rippleClass}`} />
          <span className={`ink-ripple-ring ink-ripple-ring-delayed ${rippleClass}`} />
        </div>
      )}

      {/* Foreground Notebook Spread Content */}
      <div className="relative z-10 w-full min-h-[100dvh] flex items-stretch md:items-center justify-center">
        {children}
      </div>
    </div>
  );
}

interface DeskThemeControlsProps {
  theme: DeskTheme;
  onSelectTheme: (theme: DeskTheme) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  playerLevel?: number;
  compact?: boolean;
}

/**
 * Clean 6-Theme Switcher (3 free + 3 XP-unlockable paper skins) + Reduced Motion Toggle.
 */
export function DeskThemeControls({
  theme,
  onSelectTheme,
  reducedMotion,
  onToggleReducedMotion,
  playerLevel = 99,
  compact = false,
}: DeskThemeControlsProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 ${
        compact ? 'text-xs' : 'text-xs sm:text-sm'
      }`}
    >
      <div
        className="flex flex-wrap items-center gap-1"
        role="group"
        aria-label="Desk Background Theme and Unlockable Paper Skins"
      >
        {DESK_THEME_OPTIONS.map((opt) => {
          const active = theme === opt.id;
          const unlocked = playerLevel >= opt.requiredLevel;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`theme-btn-${opt.id}`}
              aria-pressed={active}
              disabled={!unlocked}
              onClick={() => {
                if (unlocked) onSelectTheme(opt.id);
              }}
              title={
                unlocked
                  ? opt.label
                  : `${opt.label} — Unlock at Lv.${opt.requiredLevel}`
              }
              className={`notebook-tap-card rounded-xl font-ui tracking-tight inline-flex items-center gap-1.5 border-2 border-stone-900 font-semibold whitespace-nowrap ${
                compact ? 'px-2 py-1 min-h-[32px] text-[11px]' : 'px-2.5 py-1 min-h-[36px] text-xs'
              } ${
                active
                  ? 'bg-stone-900 text-amber-50 shadow-[2px_2px_0_#57534E]'
                  : unlocked
                    ? 'bg-white/90 text-stone-900 hover:bg-amber-50'
                    : 'bg-stone-200/75 text-stone-500 border-dashed cursor-not-allowed opacity-80'
              }`}
            >
              <span
                className="w-3 h-3 rounded-[4px] border border-stone-900 inline-block shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${opt.swatchBg} 55%, ${opt.swatchAccent} 55%)`,
                }}
                aria-hidden="true"
              />
              <span>{compact ? opt.shortLabel : opt.label}</span>
              {!unlocked && (
                <span className="font-mono text-[9.5px] font-bold text-red-700">
                  🔒Lv.{opt.requiredLevel}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        data-testid="reduced-motion-toggle"
        aria-pressed={reducedMotion}
        onClick={onToggleReducedMotion}
        className={`notebook-tap-card rounded-xl font-ui tracking-tight border-2 border-stone-900 font-semibold whitespace-nowrap ${
          compact ? 'px-2 py-1 min-h-[32px] text-[11px]' : 'px-2.5 py-1 min-h-[36px] text-xs'
        } ${
          reducedMotion
            ? 'bg-stone-900 text-amber-50'
            : 'bg-white/90 text-stone-800 hover:bg-amber-50'
        }`}
      >
        {reducedMotion ? 'Motion: Reduced' : 'Motion: On'}
      </button>
    </div>
  );
}
