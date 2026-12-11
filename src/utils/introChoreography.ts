import type { DeskTheme } from './themeStorage';

export const INTRO_TIMELINE = {
  totalMs: 3600,
  scene1EndMs: 900,
  coverFlipStartMs: 320,
  scene2StartMs: 900,
  heroBreakoutMs: 1460,
  scene3StartMs: 2100,
  hitStopDurationMs: 90,
  logoRevealMs: 2420,
  morphExitStartMs: 3220,
  reducedMotionTotalMs: 560,
  reducedMotionFadeOutMs: 380,
  skipMiniThapMs: 210,
} as const;

export type IntroScene = 1 | 2 | 3;

export type SeatDirection = 'top' | 'right' | 'bottom' | 'left';

export interface ScatterParchiSpec {
  id: string;
  direction: SeatDirection;
  entryX: number;
  entryY: number;
  orbitRadius: number;
  orbitAngleDeg: number;
  spinDeg: number;
  delayMs: number;
  scale: number;
}

export interface HeroParchiSpec {
  letter: 'L' | 'O' | 'C' | 'K';
  num: string;
  accent: string;
  direction: SeatDirection;
  swirlX: number;
  swirlY: number;
  restRotate: number;
  revealDelayMs: number;
}

export interface IntroThemePalette {
  coverBg: string;
  coverSpine: string;
  coverAccent: string;
  coverLabelBg: string;
  sunbeamGradient: string;
  vignetteGradient: string;
  particleColor: string;
  particleGlow: string;
  whirlStroke: string;
  splatterStroke: string;
  confettiColors: string[];
}

export interface DeskParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

const THEME_PALETTES: Record<DeskTheme, IntroThemePalette> = {
  classic: {
    coverBg: '#292524',
    coverSpine: '#991B1B',
    coverAccent: '#D97706',
    coverLabelBg: '#FEFCE8',
    sunbeamGradient:
      'linear-gradient(122deg, rgba(255, 241, 200, 0.28) 0%, rgba(255, 224, 158, 0.12) 34%, transparent 66%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 40%, rgba(28, 14, 5, 0.56) 100%)',
    particleColor: 'rgba(255, 244, 214, 0.72)',
    particleGlow: 'rgba(253, 224, 71, 0.3)',
    whirlStroke: '#1E3A8A',
    splatterStroke: '#DC2626',
    confettiColors: ['#DC2626', '#1E3A8A', '#D97706', '#059669', '#FEF08A'],
  },
  chalkboard: {
    coverBg: '#1E3A2F',
    coverSpine: '#D97706',
    coverAccent: '#86EFAC',
    coverLabelBg: '#FAF8EF',
    sunbeamGradient:
      'linear-gradient(125deg, rgba(220, 252, 231, 0.18) 0%, rgba(167, 243, 208, 0.08) 38%, transparent 70%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 38%, rgba(7, 19, 15, 0.64) 100%)',
    particleColor: 'rgba(240, 253, 244, 0.72)',
    particleGlow: 'rgba(134, 239, 172, 0.28)',
    whirlStroke: '#0F766E',
    splatterStroke: '#DC2626',
    confettiColors: ['#FEF08A', '#86EFAC', '#93C5FD', '#FCA5A5', '#F8FAFC'],
  },
  midnight: {
    coverBg: '#1E293B',
    coverSpine: '#4F46E5',
    coverAccent: '#FBBF24',
    coverLabelBg: '#FEF9C3',
    sunbeamGradient:
      'radial-gradient(ellipse at 26% 14%, rgba(254, 240, 199, 0.28) 0%, rgba(129, 140, 248, 0.11) 38%, transparent 70%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 35%, rgba(6, 9, 20, 0.74) 100%)',
    particleColor: 'rgba(254, 243, 199, 0.78)',
    particleGlow: 'rgba(251, 191, 36, 0.36)',
    whirlStroke: '#3730A3',
    splatterStroke: '#E11D48',
    confettiColors: ['#FBBF24', '#60A5FA', '#F472B6', '#34D399', '#E0E7FF'],
  },
  graph: {
    coverBg: '#0F4C81',
    coverSpine: '#1D4ED8',
    coverAccent: '#38BDF8',
    coverLabelBg: '#F0F9FF',
    sunbeamGradient:
      'linear-gradient(122deg, rgba(224, 242, 254, 0.26) 0%, rgba(186, 230, 253, 0.1) 36%, transparent 68%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 40%, rgba(12, 34, 64, 0.56) 100%)',
    particleColor: 'rgba(224, 242, 254, 0.72)',
    particleGlow: 'rgba(56, 189, 248, 0.3)',
    whirlStroke: '#1D4ED8',
    splatterStroke: '#DC2626',
    confettiColors: ['#1D4ED8', '#0284C7', '#DC2626', '#15803D', '#E0F2FE'],
  },
  exam: {
    coverBg: '#431407',
    coverSpine: '#991B1B',
    coverAccent: '#F59E0B',
    coverLabelBg: '#FFFBEB',
    sunbeamGradient:
      'linear-gradient(122deg, rgba(254, 243, 199, 0.28) 0%, rgba(253, 230, 138, 0.12) 34%, transparent 66%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 40%, rgba(36, 14, 6, 0.58) 100%)',
    particleColor: 'rgba(254, 243, 199, 0.74)',
    particleGlow: 'rgba(245, 158, 11, 0.32)',
    whirlStroke: '#991B1B',
    splatterStroke: '#DC2626',
    confettiColors: ['#B91C1C', '#1E3A8A', '#D97706', '#15803D', '#FEF3C7'],
  },
  doodle: {
    coverBg: '#2E1065',
    coverSpine: '#7C3AED',
    coverAccent: '#F472B6',
    coverLabelBg: '#FAF5FF',
    sunbeamGradient:
      'linear-gradient(122deg, rgba(243, 232, 255, 0.25) 0%, rgba(233, 213, 255, 0.1) 36%, transparent 68%)',
    vignetteGradient:
      'radial-gradient(ellipse at 50% 48%, transparent 38%, rgba(28, 10, 56, 0.62) 100%)',
    particleColor: 'rgba(243, 232, 255, 0.75)',
    particleGlow: 'rgba(192, 132, 252, 0.32)',
    whirlStroke: '#6D28D9',
    splatterStroke: '#DB2777',
    confettiColors: ['#7C3AED', '#DB2777', '#D97706', '#2563EB', '#F3E8FF'],
  },
};

export function getIntroThemePalette(theme: DeskTheme): IntroThemePalette {
  return THEME_PALETTES[theme] ?? THEME_PALETTES.classic;
}

/**
 * Deterministic 12 ambient folded parchis tossed onto the notebook page
 * from all 4 player seat directions (3 per seat: Top, Right, Bottom, Left).
 */
export function generateScatterParchis(): ScatterParchiSpec[] {
  const specs: ScatterParchiSpec[] = [];
  const directions: SeatDirection[] = ['top', 'right', 'bottom', 'left'];

  for (let i = 0; i < 12; i++) {
    const dir = directions[i % 4];
    const wave = Math.floor(i / 4); // 0, 1, 2
    const spread = (wave - 1) * 58;

    let entryX = 0;
    let entryY = 0;
    if (dir === 'top') {
      entryX = spread;
      entryY = -210 - wave * 20;
    } else if (dir === 'right') {
      entryX = 270 + wave * 24;
      entryY = spread * 0.7;
    } else if (dir === 'bottom') {
      entryX = -spread;
      entryY = 210 + wave * 20;
    } else {
      entryX = -270 - wave * 24;
      entryY = -spread * 0.7;
    }

    const orbitAngleDeg = i * 30 + 15;
    const orbitRadius = 82 + (i % 3) * 26;

    specs.push({
      id: `scatter-${dir}-${i}`,
      direction: dir,
      entryX,
      entryY,
      orbitRadius,
      orbitAngleDeg,
      spinDeg: (i % 2 === 0 ? 1 : -1) * (135 + wave * 45),
      delayMs: (i % 4) * 42 + wave * 68,
      scale: 0.72 + (i % 3) * 0.08,
    });
  }

  return specs;
}

/**
 * Four hero parchis (L · O · C · K) that break out of the clockwise swirl,
 * flip open in 3D, and pull tightly into the center before the THAP! impact.
 */
export const HERO_PARCHIS: readonly HeroParchiSpec[] = [
  {
    letter: 'L',
    num: '01',
    accent: '#DC2626',
    direction: 'left',
    swirlX: -165,
    swirlY: -78,
    restRotate: -6,
    revealDelayMs: 0,
  },
  {
    letter: 'O',
    num: '02',
    accent: '#D97706',
    direction: 'top',
    swirlX: -52,
    swirlY: -128,
    restRotate: -2,
    revealDelayMs: 95,
  },
  {
    letter: 'C',
    num: '03',
    accent: '#2563EB',
    direction: 'right',
    swirlX: 64,
    swirlY: 118,
    restRotate: 2.5,
    revealDelayMs: 190,
  },
  {
    letter: 'K',
    num: '04',
    accent: '#059669',
    direction: 'bottom',
    swirlX: 168,
    swirlY: 66,
    restRotate: 6,
    revealDelayMs: 285,
  },
];

/**
 * Accelerating procedural pencil-tap / paper-flick cadence offsets (ms relative to intro start)
 * spanning Scene 2 (0.9s–2.0s) so intervals tighten into the THAP! climax.
 */
export function getRushCadenceTimestamps(): number[] {
  return [940, 1140, 1310, 1460, 1590, 1705, 1805, 1895, 1975];
}

/**
 * Computes deterministic floating dust/chalk particles for the intro canvas.
 */
export function createDeskParticles(
  count: number,
  width: number,
  height: number
): DeskParticle[] {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const particles: DeskParticle[] = [];
  for (let i = 0; i < count; i++) {
    // Deterministic LCG-style hash so tests & SSR/client stay predictable
    const h1 = ((i * 73 + 19) % 97) / 97;
    const h2 = ((i * 41 + 37) % 89) / 89;
    const h3 = ((i * 29 + 11) % 83) / 83;
    particles.push({
      x: h1 * safeW,
      y: h2 * safeH,
      vx: 6 + h3 * 12,
      vy: -4 - h1 * 9,
      radius: 1.1 + h2 * 2.1,
      alpha: 0.25 + h3 * 0.48,
      phase: h1 * Math.PI * 2,
    });
  }
  return particles;
}

export interface ViewportIntroLayout {
  aspectRatio: number;
  orientation: 'portrait' | 'square' | 'landscape' | 'ultrawide';
  /** Horizontal & vertical scatter entry offsets from all 4 seat edges */
  scatterEntryX: number;
  scatterEntryY: number;
  /** Clockwise swirl ellipse radii (wider ellipse on desktop, balanced vertical orbit on mobile) */
  orbitRadiusX: number;
  orbitRadiusY: number;
  /** Pull-in center radius for hero L·O·C·K chits */
  heroSpreadX: number;
  /** Whirl SVG diameter scaled to viewport */
  whirlSize: number;
  /** Splatter & gooey burst SVG diameter */
  splatterSize: number;
}

/**
 * Dynamically calculates 16-parchi scatter bounds, clockwise swirl ellipse,
 * and hero chit layout from the live viewport dimensions & aspect ratio:
 * - Portrait phones (9:16, 9:20): tighter X, taller balanced vertical orbit
 * - Tablets/foldables (3:4, 4:3): balanced circular/elliptical orbit
 * - Widescreen desktops (16:9, 21:9): wider horizontal ellipse
 */
export function computeViewportIntroLayout(
  width: number,
  height: number
): ViewportIntroLayout {
  const safeW = Math.max(320, width);
  const safeH = Math.max(420, height);
  const aspectRatio = safeW / safeH;

  const orientation: ViewportIntroLayout['orientation'] =
    aspectRatio < 0.72
      ? 'portrait'
      : aspectRatio <= 1.35
        ? 'square'
        : aspectRatio >= 1.95
          ? 'ultrawide'
          : 'landscape';

  const vmin = Math.min(safeW, safeH);

  if (orientation === 'portrait') {
    const sheetW = Math.min(safeW - 32, 420);
    return {
      aspectRatio,
      orientation,
      scatterEntryX: Math.round(sheetW * 0.54),
      scatterEntryY: Math.round(Math.min(safeH * 0.28, 220)),
      orbitRadiusX: Math.round(sheetW * 0.25),
      orbitRadiusY: Math.round(Math.min(safeH * 0.145, 118)),
      heroSpreadX: Math.round(Math.min(20, sheetW * 0.052)),
      whirlSize: Math.round(Math.min(220, sheetW * 0.62)),
      splatterSize: Math.round(Math.min(248, sheetW * 0.72)),
    };
  }

  if (orientation === 'square') {
    const base = Math.min(vmin, 680);
    return {
      aspectRatio,
      orientation,
      scatterEntryX: Math.round(base * 0.36),
      scatterEntryY: Math.round(base * 0.3),
      orbitRadiusX: Math.round(base * 0.19),
      orbitRadiusY: Math.round(base * 0.16),
      heroSpreadX: 24,
      whirlSize: Math.round(Math.min(265, base * 0.42)),
      splatterSize: Math.round(Math.min(295, base * 0.48)),
    };
  }

  // Landscape (16:9, 16:10) and Ultrawide (21:9) -> wider horizontal ellipse
  const wideBoost = orientation === 'ultrawide' ? 1.16 : 1.0;
  const baseH = Math.min(safeH, 860);
  return {
    aspectRatio,
    orientation,
    scatterEntryX: Math.round(Math.min(340 * wideBoost, safeW * 0.25)),
    scatterEntryY: Math.round(Math.min(225, baseH * 0.26)),
    orbitRadiusX: Math.round(Math.min(165 * wideBoost, safeW * 0.135)),
    orbitRadiusY: Math.round(Math.min(92, baseH * 0.115)),
    heroSpreadX: Math.round(28 * wideBoost),
    whirlSize: Math.round(Math.min(290, baseH * 0.36)),
    splatterSize: Math.round(Math.min(324, baseH * 0.42)),
  };
}

/**
 * Advances particle positions smoothly by dtSec with wrap-around boundaries.
 */
export function stepDeskParticles(
  particles: DeskParticle[],
  dtSec: number,
  width: number,
  height: number
): void {
  const clampedDt = Math.min(0.05, Math.max(0, dtSec));
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.phase += clampedDt * 1.4;
    p.x += (p.vx + Math.sin(p.phase) * 4) * clampedDt;
    p.y += p.vy * clampedDt;

    if (p.x > safeW + 8) p.x = -8;
    if (p.x < -8) p.x = safeW + 8;
    if (p.y < -8) p.y = safeH + 8;
    if (p.y > safeH + 8) p.y = -8;
  }
}
