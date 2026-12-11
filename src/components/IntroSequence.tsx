import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { startIntroSoundtrack } from '../audio/webAudio';

interface IntroSequenceProps {
  onComplete: () => void;
  canSkipAfterMs?: number | null;
}

interface RadialStrokeSpec {
  id: string;
  px: number;
  py: number;
  angleDeg: number;
  length: number;
  halfWidth: number;
  startX: number;
  pokeX: number;
  detachX: number;
  vanishX: number;
}

const BOOT_HOLD_END_MS = 3000;
const BOOT_FADE_MS = 150;
const BOOT_TOTAL_MS = BOOT_HOLD_END_MS + BOOT_FADE_MS;

/**
 * Computes normalized SVG viewport dimensions (shorter edge = 600) and the exact
 * 10 perimeter-to-center charcoal ink strokes for any portrait or landscape aspect ratio.
 */
function buildRadialStrokes(viewportW: number, viewportH: number): {
  vbW: number;
  vbH: number;
  strokes: RadialStrokeSpec[];
} {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(420, viewportH);
  const scale = 600 / Math.min(safeW, safeH);
  const vbW = Math.round(safeW * scale);
  const vbH = Math.round(safeH * scale);
  const cx = vbW / 2;
  const cy = vbH / 2;

  // Exact 10 perimeter origins: 3 Left, 3 Right, 2 Top (~30%/70%), 2 Bottom (~30%/70%)
  const origins: Array<{ id: string; px: number; py: number; widthFactor: number }> = [
    { id: 'left-top', px: 0, py: 0, widthFactor: 1.04 },
    { id: 'left-mid', px: 0, py: cy, widthFactor: 1.12 },
    { id: 'left-bot', px: 0, py: vbH, widthFactor: 1.04 },
    { id: 'right-top', px: vbW, py: 0, widthFactor: 1.04 },
    { id: 'right-mid', px: vbW, py: cy, widthFactor: 1.12 },
    { id: 'right-bot', px: vbW, py: vbH, widthFactor: 1.04 },
    { id: 'top-left-center', px: vbW * 0.3, py: 0, widthFactor: 0.96 },
    { id: 'top-right-center', px: vbW * 0.7, py: 0, widthFactor: 0.96 },
    { id: 'bot-left-center', px: vbW * 0.3, py: vbH, widthFactor: 0.96 },
    { id: 'bot-right-center', px: vbW * 0.7, py: vbH, widthFactor: 0.96 },
  ];

  const strokes: RadialStrokeSpec[] = origins.map((origin) => {
    const dx = cx - origin.px;
    const dy = cy - origin.py;
    const dist = Math.hypot(dx, dy);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const length = Math.round(dist * 0.39);
    const halfWidth = Number((12.5 * origin.widthFactor).toFixed(1));

    return {
      id: origin.id,
      px: Number(origin.px.toFixed(1)),
      py: Number(origin.py.toFixed(1)),
      angleDeg: Number(angleDeg.toFixed(2)),
      length,
      halfWidth,
      // 0.00s: rounded thick tip pokes right at viewport border
      startX: Math.round(-length * 0.94),
      // 0.22s: shoots rapidly ~30% toward center while outer tail still anchors at the border
      pokeX: Math.round(-length * 0.18),
      // 0.45s: outer needle tail detaches cleanly from the border racing inward
      detachX: Math.round(dist * 0.26),
      // 0.72s-0.75s: shrinks from both ends into thin slivers near center and vanishes
      vanishX: Math.round(dist * 0.56),
    };
  });

  return { vbW, vbH, strokes };
}

/**
 * Generates a hand-drawn tapered speed-line ink path in local coordinates:
 * sharp needle tail at x = 0, swelling to a bold rounded charcoal tip at x = L.
 */
function buildTaperedStrokePath(length: number, halfWidth: number): string {
  const tipX = length;
  const bellyX = length * 0.78;
  const midX = length * 0.34;
  const tipRadius = halfWidth * 0.88;
  const r = halfWidth;

  return [
    `M 0 0`,
    `Q ${midX.toFixed(1)} ${(-r * 0.36).toFixed(1)} ${bellyX.toFixed(1)} ${(-r).toFixed(1)}`,
    `Q ${(tipX - tipRadius * 0.15).toFixed(1)} ${(-r * 1.02).toFixed(1)} ${tipX.toFixed(1)} 0`,
    `Q ${(tipX - tipRadius * 0.15).toFixed(1)} ${(r * 1.02).toFixed(1)} ${bellyX.toFixed(1)} ${r.toFixed(1)}`,
    `Q ${midX.toFixed(1)} ${(r * 0.36).toFixed(1)} 0 0`,
    `Z`,
  ].join(' ');
}

/**
 * Exact 3.0-second 2D boot-screen intro for LOCK!:
 * - Flat vintage ruled notebook page (#f2ede0 -> #e5ddc8 vignette, grain, blue-gray rules, double crimson margin)
 * - Phase 1 (0.00s–0.45s): 10 radial charcoal ink strokes converge from all 4 edges toward center
 * - Phase 2 (0.40s–0.80s): Strokes shrink & vanish by 0.75s as dry-brush "LOCK!" snaps into center
 * - Phase 3 (0.92s–1.55s): Two-ring crimson ink handoff behind LOCK! (Ring 1 on "!" -> Ring 2 on "O"/"C")
 * - Phase 4 (1.55s–3.00s): Dead-still boot logo hold, then clean 150ms fade-out into TitleScreen
 */
export function IntroSequence({ onComplete, canSkipAfterMs = null }: IntroSequenceProps) {
  const [fadingOut, setFadingOut] = useState(false);
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(1);
  const [skipReady, setSkipReady] = useState(false);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 }
  );

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const radialStage = useMemo(
    () => buildRadialStrokes(viewport.w, viewport.h),
    [viewport.w, viewport.h]
  );

  useEffect(() => {
    const stopAudio = startIntroSoundtrack(() => soundEngine.isMuted());

    const skipTimer =
      canSkipAfterMs !== null
        ? setTimeout(() => setSkipReady(true), Math.max(0, canSkipAfterMs))
        : null;
    const p2Timer = setTimeout(() => setPhase(2), 420);
    const p3Timer = setTimeout(() => setPhase(3), 920);
    const p4Timer = setTimeout(() => setPhase(4), 1550);
    const fadeTimer = setTimeout(() => setFadingOut(true), BOOT_HOLD_END_MS);
    const endTimer = setTimeout(() => {
      finishIntro();
    }, BOOT_TOTAL_MS);

    return () => {
      if (skipTimer !== null) clearTimeout(skipTimer);
      clearTimeout(p2Timer);
      clearTimeout(p3Timer);
      clearTimeout(p4Timer);
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
      stopAudio();
    };
  }, [canSkipAfterMs, finishIntro]);

  useEffect(() => {
    if (!skipReady) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [skipReady, finishIntro]);

  return (
    <div
      data-testid="intro-sequence"
      data-intro-phase={String(phase)}
      data-intro-fading={fadingOut ? 'true' : 'false'}
      data-skip-ready={skipReady ? 'true' : 'false'}
      aria-label="LOCK! Boot Screen"
      role="presentation"
      onClick={skipReady ? finishIntro : undefined}
      className={`boot-intro-paper fixed inset-0 z-[9999] w-[100dvw] h-[100dvh] overflow-hidden select-none touch-none transition-opacity duration-150 ease-linear ${
        skipReady ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      } ${fadingOut ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* Authentic Matte Paper Grain Overlay (~3.5% opacity) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.035]"
        preserveAspectRatio="none"
      >
        <filter id="boot-paper-grain-filter">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#boot-paper-grain-filter)" />
      </svg>

      {/* Double Vertical Crimson-Pink Margin Line (1px + 3px gap + 1px) */}
      <div
        data-testid="boot-double-margin"
        aria-hidden="true"
        className="boot-intro-margin"
      />

      {/* Phase 1 & 2a: Exact 10 Radial Charcoal Ink Strokes Converging Edge-to-Center */}
      <svg
        data-testid="boot-radial-strokes"
        aria-hidden="true"
        viewBox={`0 0 ${radialStage.vbW} ${radialStage.vbH}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        {radialStage.strokes.map((stroke) => (
          <g
            key={stroke.id}
            transform={`translate(${stroke.px}, ${stroke.py}) rotate(${stroke.angleDeg})`}
          >
            <path
              data-stroke-id={stroke.id}
              d={buildTaperedStrokePath(stroke.length, stroke.halfWidth)}
              fill="#1e2022"
              className="boot-radial-stroke"
              style={
                {
                  '--stroke-start-x': `${stroke.startX}px`,
                  '--stroke-poke-x': `${stroke.pokeX}px`,
                  '--stroke-detach-x': `${stroke.detachX}px`,
                  '--stroke-vanish-x': `${stroke.vanishX}px`,
                } as React.CSSProperties
              }
            />
          </g>
        ))}
      </svg>

      {/* Centered Responsive Hero SVG Stage: Crimson Ink Rings Strictly Behind Dry-Brush "LOCK!" */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          data-testid="boot-hero-svg"
          viewBox="0 0 600 320"
          className="boot-hero-stage overflow-visible"
          role="img"
          aria-label="LOCK!"
        >
          <defs>
            {/* Subtle dry-brush marker-bristle texture for charcoal LOCK! wordmark */}
            <filter
              id="boot-dry-brush-text"
              x="-8%"
              y="-8%"
              width="116%"
              height="116%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.065 0.14"
                numOctaves="2"
                seed="7"
                result="bristle"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="bristle"
                scale="2.6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>

            {/* Matching organic hand-drawn crimson ink edge texture for both rings */}
            <filter
              id="boot-crimson-ink-filter"
              x="-12%"
              y="-12%"
              width="124%"
              height="124%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.045"
                numOctaves="2"
                seed="11"
                result="inkGrain"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="inkGrain"
                scale="2.4"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>

          {/* LAYER 1 (STRICTLY BEHIND LETTERS): Two-Ring Crimson Ink Handoff */}
          <g data-testid="boot-rings-layer" filter="url(#boot-crimson-ink-filter)">
            {/* Ring 1 (Exclamation Ring): Pops around "!" at 0.92s, overlaps Ring 2 ~1.20s, fades by 1.55s */}
            <path
              data-testid="boot-ring-bang"
              className="boot-ring-bang"
              d="M 462 103 C 494 102 518 126 517 158 C 516 190 492 213 460 212 C 428 211 405 188 406 156 C 407 124 431 104 462 103 Z"
              fill="none"
              stroke="#c92a2a"
              strokeWidth="10.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Ring 2 (Hero Center Ring): Bolder crimson ink centered behind O & C, dead-still from 1.35s–3.00s */}
            <path
              data-testid="boot-ring-hero"
              className="boot-ring-hero"
              d="M 281 56 C 337 54 381 100 379 159 C 377 217 334 263 279 261 C 224 259 183 215 185 157 C 187 99 227 58 281 56 Z"
              fill="none"
              stroke="#c92a2a"
              strokeWidth="15.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* LAYER 2 (STRICTLY ON TOP): Dry-Brush Charcoal "LOCK!" Wordmark */}
          <g
            data-testid="boot-wordmark-layer"
            className="boot-wordmark-reveal"
            filter="url(#boot-dry-brush-text)"
          >
            <g transform="translate(300, 160) skewX(-5) translate(-300, -160)">
              <text
                x="148"
                y="200"
                textAnchor="middle"
                fill="#1c1e20"
                fontFamily="'Permanent Marker', Impact, 'Arial Black', sans-serif"
                fontSize="120"
                fontWeight="700"
              >
                L
              </text>
              <text
                x="236"
                y="196"
                textAnchor="middle"
                fill="#1c1e20"
                fontFamily="'Permanent Marker', Impact, 'Arial Black', sans-serif"
                fontSize="122"
                fontWeight="700"
              >
                O
              </text>
              <text
                x="320"
                y="199"
                textAnchor="middle"
                fill="#1c1e20"
                fontFamily="'Permanent Marker', Impact, 'Arial Black', sans-serif"
                fontSize="121"
                fontWeight="700"
              >
                C
              </text>
              <text
                x="404"
                y="197"
                textAnchor="middle"
                fill="#1c1e20"
                fontFamily="'Permanent Marker', Impact, 'Arial Black', sans-serif"
                fontSize="120"
                fontWeight="700"
              >
                K
              </text>
              <text
                x="462"
                y="196"
                textAnchor="middle"
                fill="#1c1e20"
                fontFamily="'Permanent Marker', Impact, 'Arial Black', sans-serif"
                fontSize="122"
                fontWeight="700"
                transform="rotate(7 462 158)"
              >
                !
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Repeat-launch subtle Tap to Skip label after 600ms */}
      {skipReady && (
        <div
          data-testid="intro-skip-hint"
          className="absolute bottom-6 right-6 z-20 rounded-full bg-white/80 border border-stone-900/35 px-3 py-1 font-mono text-[11px] font-semibold text-stone-700 shadow-xs transition-opacity duration-200"
        >
          Tap to skip
        </div>
      )}
    </div>
  );
}
