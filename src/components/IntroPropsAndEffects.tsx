import React, { useEffect, useRef } from 'react';
import rough from 'roughjs';
import {
  createDeskParticles,
  getIntroThemePalette,
  stepDeskParticles,
} from '../utils/introChoreography';
import type { DeskTheme } from '../utils/themeStorage';

interface IntroDustCanvasProps {
  theme: DeskTheme;
  reducedMotion: boolean;
  paused?: boolean;
}

/**
 * Lightweight 60fps canvas rendering drifting warm sunlight dust (Classic),
 * chalk motes (Chalkboard), or study-lamp sparkles (Midnight).
 * Strictly no-ops in Reduced Motion and cleans up its RAF & ResizeObserver cleanly.
 */
export function IntroDustCanvas({
  theme,
  reducedMotion,
  paused = false,
}: IntroDustCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = getIntroThemePalette(theme);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const particleCount = width < 640 ? 22 : 36;
    const particles = createDeskParticles(particleCount, width, height);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      const dtSec = (now - lastTime) / 1000;
      lastTime = now;

      if (pausedRef.current) return;

      stepDeskParticles(particles, dtSec, width, height);
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pulse = 0.72 + Math.sin(p.phase * 1.5) * 0.28;
        ctx.save();
        ctx.globalAlpha = p.alpha * pulse;
        ctx.fillStyle = palette.particleGlow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = palette.particleColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [theme, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="intro-dust-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] w-full h-full"
    />
  );
}

/**
 * Tactile classroom desk props resting along the outer edges (wooden #2 pencil + rubber eraser).
 */
export function DeskEdgeProps({ theme }: { theme: DeskTheme }) {
  const shadowColor =
    theme === 'midnight' ? 'rgba(0,0,0,0.58)' : 'rgba(20,12,6,0.34)';

  return (
    <div
      data-testid="intro-desk-props"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[6] overflow-hidden"
    >
      {/* Hand-drawn Yellow Wooden Pencil along the left/bottom desk edge */}
      <svg
        viewBox="0 0 280 56"
        className="hidden sm:block absolute bottom-[12%] -left-10 lg:left-[3%] w-[210px] lg:w-[250px] h-auto -rotate-[14deg]"
        style={{ filter: `drop-shadow(4px 7px 6px ${shadowColor})` }}
      >
        {/* Eraser tip */}
        <rect x="10" y="14" width="24" height="26" rx="4" fill="#F472B6" stroke="#1C1917" strokeWidth="2.5" />
        {/* Brass ferrule */}
        <rect x="32" y="14" width="18" height="26" fill="#D4D4D8" stroke="#1C1917" strokeWidth="2.5" />
        <line x1="38" y1="15" x2="38" y2="39" stroke="#52525B" strokeWidth="1.5" />
        <line x1="44" y1="15" x2="44" y2="39" stroke="#52525B" strokeWidth="1.5" />
        {/* Hexagonal pencil body */}
        <rect x="50" y="14" width="172" height="26" fill="#FACC15" stroke="#1C1917" strokeWidth="2.5" />
        <line x1="50" y1="22" x2="222" y2="22" stroke="#CA8A04" strokeWidth="1.8" />
        <line x1="50" y1="32" x2="222" y2="32" stroke="#EAB308" strokeWidth="1.8" />
        {/* Sharpened wood cone */}
        <polygon points="222,14 268,27 222,40" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Graphite tip */}
        <polygon points="252,22.5 268,27 252,31.5" fill="#1C1917" />
      </svg>

      {/* Classic Dual-Tone Classroom Rubber Eraser along top-right desk edge */}
      <svg
        viewBox="0 0 116 74"
        className="hidden sm:block absolute top-[14%] right-[3%] lg:right-[6%] w-[88px] lg:w-[104px] h-auto rotate-[16deg]"
        style={{ filter: `drop-shadow(4px 6px 5px ${shadowColor})` }}
      >
        <rect x="8" y="12" width="100" height="48" rx="6" fill="#FAF8EF" stroke="#1C1917" strokeWidth="2.6" />
        <path d="M70 12 H102 Q108 12 108 18 V54 Q108 60 102 60 H70 Z" fill="#2563EB" stroke="#1C1917" strokeWidth="2.6" />
        {/* Paper sleeve */}
        <rect x="28" y="10" width="46" height="52" fill="#FEF3C7" stroke="#1C1917" strokeWidth="2.4" />
        <line x1="35" y1="24" x2="66" y2="24" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
        <line x1="39" y1="34" x2="62" y2="34" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="35" y1="44" x2="66" y2="44" stroke="#DC2626" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

interface RoughWhirlArcsSvgProps {
  stroke: string;
  size?: number;
  className?: string;
}

/**
 * Rapid, sketchy Rough.js clockwise motion arcs drawn around the center
 * during Scene 2's 16-parchi rush whirl.
 */
export function RoughWhirlArcsSvg({
  stroke,
  size = 280,
  className = '',
}: RoughWhirlArcsSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    try {
      const rc = rough.svg(svg);
      const cx = size / 2;
      const cy = size / 2;

      // 3 staggered clockwise sketchy arcs
      const arcs: Array<[number, number, number, number]> = [
        [size * 0.84, size * 0.84, -Math.PI * 0.85, -Math.PI * 0.22],
        [size * 0.84, size * 0.84, -Math.PI * 0.05, Math.PI * 0.52],
        [size * 0.84, size * 0.84, Math.PI * 0.72, Math.PI * 1.12],
        [size * 0.62, size * 0.62, -Math.PI * 0.45, Math.PI * 0.15],
        [size * 0.62, size * 0.62, Math.PI * 0.55, Math.PI * 1.15],
      ];

      arcs.forEach(([w, h, start, stop], idx) => {
        const arc = rc.arc(cx, cy, w, h, start, stop, false, {
          stroke,
          strokeWidth: idx < 3 ? 2.4 : 1.8,
          roughness: 2.1,
          bowing: 1.8,
          seed: 101 + idx * 7,
        });
        svg.appendChild(arc);
      });

      // Sketchy clockwise arrowhead accents
      const arrow1 = rc.linearPath(
        [
          [cx + size * 0.35, cy - size * 0.28],
          [cx + size * 0.41, cy - size * 0.19],
          [cx + size * 0.31, cy - size * 0.18],
        ],
        { stroke, strokeWidth: 2.2, roughness: 1.6, seed: 201 }
      );
      const arrow2 = rc.linearPath(
        [
          [cx - size * 0.34, cy + size * 0.27],
          [cx - size * 0.41, cy + size * 0.18],
          [cx - size * 0.3, cy + size * 0.17],
        ],
        { stroke, strokeWidth: 2.2, roughness: 1.6, seed: 202 }
      );
      svg.appendChild(arrow1);
      svg.appendChild(arrow2);
    } catch {
      // Safe fallback
    }
  }, [stroke, size]);

  return (
    <svg
      ref={svgRef}
      data-testid="rough-whirl-arcs"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className={className}
    />
  );
}

interface RoughInkSplatterSvgProps {
  stroke: string;
  size?: number;
  className?: string;
}

/**
 * Hand-drawn Rough.js expanding ink-splatter ring + radial speed ticks for Scene 3's THAP! impact.
 */
export function RoughInkSplatterSvg({
  stroke,
  size = 300,
  className = '',
}: RoughInkSplatterSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    try {
      const rc = rough.svg(svg);
      const cx = size / 2;
      const cy = size / 2;

      // Double hand-drawn rough impact ring
      svg.appendChild(
        rc.circle(cx, cy, size * 0.72, {
          stroke,
          strokeWidth: 2.8,
          roughness: 2.6,
          bowing: 2.0,
          fill: 'none',
          seed: 301,
        })
      );
      svg.appendChild(
        rc.circle(cx, cy, size * 0.84, {
          stroke,
          strokeWidth: 1.6,
          roughness: 2.8,
          strokeLineDash: [8, 7],
          fill: 'none',
          seed: 302,
        })
      );

      // 10 radial impact burst lines + ink droplets
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI * 2) / 10 + 0.18;
        const r1 = size * 0.37;
        const r2 = size * (i % 2 === 0 ? 0.47 : 0.43);
        const x1 = cx + Math.cos(angle) * r1;
        const y1 = cy + Math.sin(angle) * r1;
        const x2 = cx + Math.cos(angle) * r2;
        const y2 = cy + Math.sin(angle) * r2;
        svg.appendChild(
          rc.line(x1, y1, x2, y2, {
            stroke,
            strokeWidth: i % 2 === 0 ? 2.6 : 1.8,
            roughness: 1.7,
            seed: 310 + i,
          })
        );

        const dotR = size * 0.485;
        const dx = cx + Math.cos(angle + 0.14) * dotR;
        const dy = cy + Math.sin(angle + 0.14) * dotR;
        svg.appendChild(
          rc.circle(dx, dy, i % 3 === 0 ? 7 : 4.5, {
            stroke,
            fill: stroke,
            fillStyle: 'solid',
            roughness: 1.2,
            seed: 340 + i,
          })
        );
      }
    } catch {
      // Safe fallback
    }
  }, [stroke, size]);

  return (
    <svg
      ref={svgRef}
      data-testid="rough-ink-splatter"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className={className}
    />
  );
}

/**
 * Organic morphing liquid-ink ambient blobs floating softly across the desk
 * using strictly the active theme's existing palette tokens (no new colors).
 */
export function LiquidInkBlobsBackdrop({
  theme,
  reducedMotion,
}: {
  theme: DeskTheme;
  reducedMotion: boolean;
}) {
  if (reducedMotion) return null;
  const palette = getIntroThemePalette(theme);

  return (
    <div
      data-testid="intro-liquid-blobs"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[4] overflow-hidden"
    >
      <svg
        viewBox="0 0 260 260"
        className="intro-liquid-blob-a absolute -top-10 -left-10 w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] opacity-[0.16]"
      >
        <path
          fill={palette.whirlStroke}
          d="M62,48 C118,8 206,24 228,96 C250,168 184,234 106,226 C28,218 6,88 62,48 Z"
        />
      </svg>

      <svg
        viewBox="0 0 260 260"
        className="intro-liquid-blob-b absolute -bottom-12 -right-8 w-[250px] h-[250px] sm:w-[330px] sm:h-[330px] opacity-[0.16]"
      >
        <path
          fill={palette.coverSpine}
          d="M52,66 C112,18 214,48 228,132 C242,216 154,248 82,222 C10,196 -8,114 52,66 Z"
        />
      </svg>

      <svg
        viewBox="0 0 220 220"
        className="intro-liquid-blob-c absolute top-[12%] right-[12%] w-[160px] h-[160px] sm:w-[210px] sm:h-[210px] opacity-[0.14]"
      >
        <path
          fill={palette.coverAccent}
          d="M68,26 C126,-2 194,44 188,110 C182,176 106,204 52,166 C-2,128 10,54 68,26 Z"
        />
      </svg>
    </div>
  );
}

const GOOEY_TENDRILS = [
  { angle: -155, dist: 76, r: 13, delay: 0 },
  { angle: -102, dist: 84, r: 15, delay: 0.015 },
  { angle: -48, dist: 78, r: 13, delay: 0.025 },
  { angle: 4, dist: 86, r: 16, delay: 0.01 },
  { angle: 56, dist: 80, r: 14, delay: 0.02 },
  { angle: 112, dist: 82, r: 15, delay: 0.008 },
  { angle: 162, dist: 74, r: 12, delay: 0.03 },
] as const;

/**
 * Gooey SVG ink-droplet burst (`feGaussianBlur` + `feColorMatrix` alpha contrast)
 * so the "THAP!" slam explodes into flowing liquid-ink tendrils & viscous ripples.
 * Uses GPU `translate3d` transforms on compact 240x240 filter coordinates for 60fps.
 */
export function GooeyThapInkBurst({
  color,
  size = 320,
  hitStopActive,
  reducedMotion,
}: {
  color: string;
  size?: number;
  hitStopActive: boolean;
  reducedMotion: boolean;
}) {
  if (reducedMotion) return null;

  const cx = 120;
  const cy = 120;

  return (
    <svg
      data-testid="intro-gooey-burst"
      width={size}
      height={size}
      viewBox="0 0 240 240"
      aria-hidden="true"
      className="pointer-events-none absolute overflow-visible"
    >
      <defs>
        <filter id="lock-thap-goo-filter" x="-12%" y="-12%" width="124%" height="124%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
          />
        </filter>
      </defs>

      {/* Viscous liquid-ink core & splitting tendrils */}
      <g filter="url(#lock-thap-goo-filter)" opacity={0.34}>
        <circle
          cx={cx}
          cy={cy}
          r={38}
          fill={color}
          className="intro-viscous-core"
          style={{
            transformOrigin: `${cx}px ${cy}px`,
            transform: hitStopActive ? 'scale(0.84)' : 'scale(1.08)',
            transition: 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        {GOOEY_TENDRILS.map((t, idx) => {
          const rad = (t.angle * Math.PI) / 180;
          const dist = hitStopActive ? t.dist * 0.42 : t.dist;
          const dx = Math.cos(rad) * dist;
          const dy = Math.sin(rad) * dist;
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={t.r}
              fill={color}
              style={{
                transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`,
                transition: `transform 380ms cubic-bezier(0.16, 1, 0.3, 1) ${t.delay}s`,
              }}
            />
          );
        })}
      </g>

      {/* Concentric viscous ripple rings */}
      <circle
        cx={cx}
        cy={cy}
        r={74}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray="18 10"
        className="intro-viscous-ripple"
      />
      <circle
        cx={cx}
        cy={cy}
        r={58}
        fill="none"
        stroke={color}
        strokeWidth="2"
        className="intro-viscous-ripple-delayed"
      />
    </svg>
  );
}

/**
 * Multi-lobed organic liquid-ink wave wipe transitioning seamlessly
 * from the intro (or interactive Skip) into the live TitleScreen.
 * Uses strictly the active theme's existing cover & ink colors.
 */
export function LiquidInkWaveWipe({
  theme,
  active,
  reducedMotion,
}: {
  theme: DeskTheme;
  active: boolean;
  reducedMotion: boolean;
}) {
  if (!active || reducedMotion) return null;
  const palette = getIntroThemePalette(theme);

  return (
    <div
      data-testid="intro-liquid-wave-wipe"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="intro-liquid-wave-curtain w-full h-[140%] -top-[20%] relative"
      >
        {/* Leading red-ink lobe */}
        <path
          fill={palette.splatterStroke}
          fillOpacity="0.92"
          d="M0,120 C220,250 380,10 640,140 C880,260 1120,20 1440,130 L1440,900 L0,900 Z"
        />
        {/* Main dark notebook-ink wave lobe */}
        <path
          fill={palette.coverBg}
          fillOpacity="0.96"
          d="M0,190 C260,70 460,290 740,175 C990,70 1200,260 1440,170 L1440,900 L0,900 Z"
        />
        {/* Trailing theme accent ribbon */}
        <path
          fill={palette.coverSpine}
          fillOpacity="0.88"
          d="M0,255 C280,340 520,160 820,275 C1060,365 1260,180 1440,250 L1440,900 L0,900 Z"
        />
      </svg>
    </div>
  );
}
