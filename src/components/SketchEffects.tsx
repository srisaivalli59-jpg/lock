import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import rough from 'roughjs';
import { annotate } from 'rough-notation';
import type { DeskTheme } from '../utils/themeStorage';

const THEME_CONFETTI_PALETTES: Record<DeskTheme, string[]> = {
  classic: ['#1E3A8A', '#DC2626', '#D97706', '#059669', '#FEF08A'],
  chalkboard: ['#FEF08A', '#86EFAC', '#93C5FD', '#FCA5A5', '#F8FAFC'],
  midnight: ['#FBBF24', '#60A5FA', '#F472B6', '#34D399', '#E0E7FF'],
  graph: ['#1D4ED8', '#0284C7', '#DC2626', '#15803D', '#E0F2FE'],
  exam: ['#B91C1C', '#1E3A8A', '#D97706', '#15803D', '#FEF3C7'],
  doodle: ['#7C3AED', '#DB2777', '#D97706', '#2563EB', '#F3E8FF'],
};

/**
 * Fires a tactile notebook-ink confetti pop when a player wins a round.
 * Strictly no-ops when Reduced Motion is active.
 */
export function fireRoundWinConfetti(theme: DeskTheme = 'classic', reducedMotion = false): void {
  if (reducedMotion) return;
  try {
    void confetti({
      particleCount: 52,
      spread: 68,
      origin: { y: 0.62 },
      colors: THEME_CONFETTI_PALETTES[theme] ?? THEME_CONFETTI_PALETTES.classic,
      disableForReducedMotion: true,
    });
  } catch {
    // Safe fallback in headless or restricted canvas environments
  }
}

/**
 * Fires a double-burst celebratory confetti salvo when a Match Champion is crowned.
 * Strictly no-ops when Reduced Motion is active.
 */
export function fireChampionConfetti(theme: DeskTheme = 'classic', reducedMotion = false): void {
  if (reducedMotion) return;
  const colors = THEME_CONFETTI_PALETTES[theme] ?? THEME_CONFETTI_PALETTES.classic;
  try {
    void confetti({
      particleCount: 64,
      angle: 60,
      spread: 58,
      origin: { x: 0.16, y: 0.65 },
      colors,
      disableForReducedMotion: true,
    });
    void confetti({
      particleCount: 64,
      angle: 120,
      spread: 58,
      origin: { x: 0.84, y: 0.65 },
      colors,
      disableForReducedMotion: true,
    });
  } catch {
    // Safe fallback
  }
}

/**
 * Fires a crisp radial ink-spark/confetti burst centered on the cinematic THAP! slam.
 * Strictly no-ops when Reduced Motion is active.
 */
export function fireIntroSlapBurst(theme: DeskTheme = 'classic', reducedMotion = false): void {
  if (reducedMotion) return;
  const colors = THEME_CONFETTI_PALETTES[theme] ?? THEME_CONFETTI_PALETTES.classic;
  try {
    void confetti({
      particleCount: 42,
      spread: 360,
      startVelocity: 28,
      ticks: 68,
      gravity: 0.9,
      scalar: 0.85,
      origin: { x: 0.5, y: 0.5 },
      colors,
      disableForReducedMotion: true,
    });
  } catch {
    // Safe fallback in headless environments
  }
}

interface RoughHighlightProps {
  children: React.ReactNode;
  type?: 'highlight' | 'underline' | 'circle' | 'box' | 'strike-through' | 'crossed-off';
  color?: string;
  show?: boolean;
  reducedMotion?: boolean;
  strokeWidth?: number;
  className?: string;
}

/**
 * Hand-drawn RoughNotation highlighter / underline / circle / crossed-off wrapper.
 * Automatically disables ink stroke animation when Reduced Motion is active
 * and cleans up its SVG overlay cleanly on unmount.
 */
export function RoughHighlight({
  children,
  type = 'highlight',
  color = '#FEF08A',
  show = true,
  reducedMotion = false,
  strokeWidth = 2.2,
  className = '',
}: RoughHighlightProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !show) return;

    let annotation: ReturnType<typeof annotate> | null = null;
    try {
      annotation = annotate(el, {
        type,
        color,
        animate: !reducedMotion,
        animationDuration: reducedMotion ? 0 : 420,
        padding: type === 'circle' ? 6 : type === 'crossed-off' ? 3 : 2,
        strokeWidth,
      });
      annotation.show();
    } catch {
      // Safe fallback if element is detached
    }

    return () => {
      try {
        annotation?.remove();
      } catch {
        // Ignore teardown race
      }
    };
  }, [type, color, show, reducedMotion, strokeWidth]);

  return (
    <span ref={ref} data-rough-annotation={type} className={`inline-block ${className}`}>
      {children}
    </span>
  );
}

interface RoughRingProps {
  size?: number;
  stroke?: string;
  roughness?: number;
  seed?: number;
  className?: string;
}

/**
 * Hand-drawn RoughJS sketchy circle ring rendered behind the central LOCK! button.
 * Uses a stable deterministic seed so it never jitters across 65ms timer ticks.
 */
export function RoughRingSvg({
  size = 154,
  stroke = '#1C1917',
  roughness = 2.0,
  seed = 16,
  className = '',
}: RoughRingProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }
    try {
      const rc = rough.svg(svg);
      const circle = rc.circle(size / 2, size / 2, size - 14, {
        stroke,
        strokeWidth: 2,
        roughness,
        bowing: 1.6,
        fill: 'none',
        seed,
      });
      svg.appendChild(circle);
    } catch {
      // Safe fallback
    }
  }, [size, stroke, roughness, seed]);

  return (
    <svg
      ref={svgRef}
      data-testid="rough-lock-ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className={className}
    />
  );
}
