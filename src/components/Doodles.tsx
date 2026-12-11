import React from 'react';
import { getCustomItemInitials } from '../game/topics';
import type { PlayerSeatState } from '../game/types';

/** Bespoke inline SVG Title Lockup for "LOCK!" with tilted circular crimson 16 PARCHI THAP rubber-stamp seal */
export function TitleLockupSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="-4 -6 392 138"
      className={className}
      role="img"
      aria-label="LOCK! — 16 Parchi Thap"
    >
      {/* Hand-drawn paper banner backing */}
      <path
        d="M16 22 L344 14 L336 96 L22 104 Z"
        fill="#FEF3C7"
        stroke="#1C1917"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Corner masking tape pieces */}
      <path
        d="M6 14 L44 6 L48 22 L10 30 Z"
        fill="#E7E5E4"
        fillOpacity="0.88"
        stroke="#1C1917"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M312 10 L350 4 L353 19 L315 25 Z"
        fill="#E7E5E4"
        fillOpacity="0.85"
        stroke="#1C1917"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Sketch exclamation bursts */}
      <g stroke="#DC2626" strokeWidth="3" strokeLinecap="round">
        <line x1="296" y1="26" x2="312" y2="18" />
        <line x1="302" y1="40" x2="318" y2="40" />
        <line x1="296" y1="53" x2="310" y2="58" />
      </g>
      {/* Main Marker Wordmark */}
      <text
        x="170"
        y="78"
        textAnchor="middle"
        className="font-display"
        fontSize="62"
        fill="#1C1917"
        stroke="#FFFFFF"
        strokeWidth="6"
        paintOrder="stroke fill"
        letterSpacing="3"
      >
        LOCK!
      </text>
      {/* Red marker underline swoosh */}
      <path
        d="M62 90 Q170 81 272 89"
        fill="none"
        stroke="#DC2626"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Tilted Circular Crimson Rubber-Stamp Seal ("16 PARCHI THAP") in Bottom-Right Corner */}
      <g transform="translate(332 88) rotate(-13)" aria-hidden="true">
        <circle
          cx="0"
          cy="0"
          r="30"
          fill="#FEF2F2"
          fillOpacity="0.92"
          stroke="#B91C1C"
          strokeWidth="2.6"
        />
        <circle
          cx="0"
          cy="0"
          r="25"
          fill="none"
          stroke="#B91C1C"
          strokeWidth="1.3"
          strokeDasharray="3.5 2.5"
        />
        <line x1="-18" y1="-8" x2="18" y2="-8" stroke="#B91C1C" strokeWidth="1.1" strokeOpacity="0.7" />
        <line x1="-18" y1="10" x2="18" y2="10" stroke="#B91C1C" strokeWidth="1.1" strokeOpacity="0.7" />
        <text
          x="0"
          y="-11"
          textAnchor="middle"
          className="font-mono"
          fontSize="7.4"
          fontWeight="700"
          fill="#B91C1C"
          letterSpacing="0.8"
        >
          ★ 16 ★
        </text>
        <text
          x="0"
          y="4.5"
          textAnchor="middle"
          className="font-display"
          fontSize="11.5"
          fill="#B91C1C"
          letterSpacing="0.6"
        >
          PARCHI
        </text>
        <text
          x="0"
          y="18.5"
          textAnchor="middle"
          className="font-mono"
          fontSize="7.6"
          fontWeight="700"
          fill="#B91C1C"
          letterSpacing="1.4"
        >
          THAP
        </text>
      </g>
    </svg>
  );
}

/** Masking tape strip doodle */
export function MaskingTapeSvg({ className = 'w-14 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 24" className={className} aria-hidden="true">
      <path
        d="M4 3 L76 2 L73 10 L77 18 L74 22 L5 21 L2 14 L6 8 Z"
        fill="#F5F0DC"
        fillOpacity="0.88"
        stroke="#78716C"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <line x1="14" y1="8" x2="64" y2="8" stroke="#D6D3D1" strokeWidth="1" />
    </svg>
  );
}

/** Paper clip doodle */
export function PaperClipSvg({ className = 'w-6 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 48" className={className} aria-hidden="true" fill="none">
      <path
        d="M19 11 V34 C19 39.5 14.5 43 9.5 43 C4.5 43 2 39 2 34 V12 C2 6.5 6.5 3 12 3 C17.5 3 22 6.5 22 12 V31 C22 34.5 19.5 37 16 37 C12.5 37 10 34.5 10 31 V14"
        stroke="#334155"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Dashed clockwise arrow doodle */
export function ClockwiseArrowSvg({
  className = 'w-8 h-8',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true" fill="none">
      <path
        d="M8 24 A15 15 0 0 1 32 13"
        stroke={active ? '#DC2626' : '#57534E'}
        strokeWidth={active ? '3' : '2.2'}
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <path
        d="M27 7 L34 14 L25 18"
        stroke={active ? '#DC2626' : '#57534E'}
        strokeWidth={active ? '3' : '2.2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hand-drawn Mechanical Stopwatch SVG for Fast Simultaneous Rush */
export function StopwatchSvg({
  progress,
  secondsText,
  urgent = false,
}: {
  /** 0 to 1 remaining fraction */
  progress: number;
  secondsText: string;
  urgent?: boolean;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const angle = (1 - clamped) * 360;
  return (
    <div className="inline-flex items-center gap-2 select-none" aria-label={`Rush timer ${secondsText} seconds`}>
      <svg viewBox="0 0 48 54" className="w-10 h-11 shrink-0" aria-hidden="true">
        {/* Top crown button */}
        <rect x="19" y="2" width="10" height="5" rx="1.5" fill="#D6D3D1" stroke="#1C1917" strokeWidth="2" />
        <line x1="24" y1="7" x2="24" y2="11" stroke="#1C1917" strokeWidth="2.5" />
        {/* Side pusher */}
        <line x1="36" y1="12" x2="40" y2="8" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
        {/* Watch body */}
        <circle
          cx="24"
          cy="30"
          r="18"
          fill={urgent ? '#FEE2E2' : '#FFFBEB'}
          stroke="#1C1917"
          strokeWidth="2.8"
        />
        {/* Ticks */}
        <line x1="24" y1="15" x2="24" y2="18" stroke="#1C1917" strokeWidth="2" />
        <line x1="39" y1="30" x2="36" y2="30" stroke="#1C1917" strokeWidth="2" />
        <line x1="24" y1="45" x2="24" y2="42" stroke="#1C1917" strokeWidth="2" />
        <line x1="9" y1="30" x2="12" y2="30" stroke="#1C1917" strokeWidth="2" />
        {/* Sweeping hand */}
        <g transform={`rotate(${angle} 24 30)`}>
          <line
            x1="24"
            y1="30"
            x2="24"
            y2="16"
            stroke={urgent ? '#DC2626' : '#2563EB'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
        <circle cx="24" cy="30" r="2.5" fill="#1C1917" />
      </svg>
      <div className="leading-tight">
        <div className="font-ui text-[11px] uppercase tracking-tight text-stone-600 font-bold">
          Rush Beat
        </div>
        <div
          className={`font-mono font-bold text-lg sm:text-xl leading-none ${
            urgent ? 'text-red-600' : 'text-stone-900'
          }`}
        >
          {secondsText}s
        </div>
      </div>
    </div>
  );
}

/** Shaking Cards Badge Doodle for Table Shake */
export function TableShakeBadgeSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true" fill="none">
      <rect x="11" y="10" width="16" height="22" rx="2" transform="rotate(-12 11 10)" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.2" />
      <rect x="17" y="11" width="16" height="22" rx="2" transform="rotate(10 17 11)" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.2" />
      <path d="M4 16 Q2 22 5 28" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M40 16 Q42 22 39 28" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Pencil-sketched Mute / Unmute Icon */
export function PencilSpeakerSvg({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true" fill="none">
      <path
        d="M4 11 H9 L16 5 V23 L9 17 H4 Z"
        fill="#FEF3C7"
        stroke="#1C1917"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {muted ? (
        <>
          <line x1="19" y1="10" x2="25" y2="18" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="10" x2="19" y2="18" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M19 10 Q22 14 19 18" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M22 7 Q26.5 14 22 21" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Pencil-sketched Musical Note Icon for Procedural BGM Toggle */
export function PencilMusicNoteSvg({
  enabled,
  className = 'w-5 h-5',
}: {
  enabled: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true" fill="none">
      <path
        d="M11 20 V8 L22 5.5 V17.5"
        stroke="#1C1917"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 11.5 L22 9"
        stroke="#1C1917"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse
        cx="8.5"
        cy="20.5"
        rx="3.3"
        ry="2.5"
        transform="rotate(-18 8.5 20.5)"
        fill={enabled ? '#FEF08A' : '#E7E5E4'}
        stroke="#1C1917"
        strokeWidth="2.1"
      />
      <ellipse
        cx="19.5"
        cy="18"
        rx="3.3"
        ry="2.5"
        transform="rotate(-18 19.5 18)"
        fill={enabled ? '#FEF08A' : '#E7E5E4'}
        stroke="#1C1917"
        strokeWidth="2.1"
      />
      {!enabled && (
        <line
          x1="4.5"
          y1="23.5"
          x2="23.5"
          y2="4.5"
          stroke="#DC2626"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Spiral Notebook Binding Rings */
export function SpiralRingsColumn() {
  const rings = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div className="hidden md:flex flex-col justify-evenly items-center w-9 shrink-0 z-20 select-none pointer-events-none -mx-4">
      {rings.map((idx) => (
        <svg key={idx} viewBox="0 0 44 24" className="w-10 h-6" aria-hidden="true">
          {/* Punched holes */}
          <circle cx="7" cy="12" r="4" fill="#3F3F46" />
          <circle cx="37" cy="12" r="4" fill="#3F3F46" />
          {/* Metallic wire coil */}
          <path
            d="M7 12 C11 3, 33 3, 37 12"
            fill="none"
            stroke="#27272A"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M9 10 C13 4, 31 4, 35 10"
            fill="none"
            stroke="#D4D4D8"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}

/** Hand-Sketched Classroom Student Portraits for Polaroid Avatars (Golu · Speedy, Priya · Bluffer, Amit · Calm) */
export function AvatarSketchSvg({
  avatarKey,
  className = 'w-11 h-11',
}: {
  avatarKey: PlayerSeatState['avatarKey'];
  className?: string;
}) {
  const palettes: Record<
    PlayerSeatState['avatarKey'],
    {
      bg: string;
      shirt: string;
      hair: string;
      style: 'you' | 'golu' | 'priya' | 'amit' | 'guest1' | 'guest2' | 'guest3';
    }
  > = {
    you: { bg: '#FEF3C7', shirt: '#2563EB', hair: '#1C1917', style: 'you' },
    golu: { bg: '#DBEAFE', shirt: '#DC2626', hair: '#292524', style: 'golu' },
    rahul: { bg: '#DBEAFE', shirt: '#DC2626', hair: '#292524', style: 'golu' },
    priya: { bg: '#FCE7F3', shirt: '#059669', hair: '#1C1917', style: 'priya' },
    amit: { bg: '#DCFCE7', shirt: '#D97706', hair: '#292524', style: 'amit' },
    guest1: { bg: '#E0E7FF', shirt: '#7C3AED', hair: '#1C1917', style: 'guest1' },
    guest2: { bg: '#FFEDD5', shirt: '#0D9488', hair: '#292524', style: 'guest2' },
    guest3: { bg: '#FEF9C3', shirt: '#E11D48', hair: '#1C1917', style: 'guest3' },
  };
  const p = palettes[avatarKey] ?? palettes.you;

  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <rect x="2" y="2" width="52" height="52" rx="10" fill={p.bg} stroke="#1C1917" strokeWidth="2.2" />
      {/* Shoulders + School Collar */}
      <path d="M9 54 C11 41, 45 41, 47 54" fill={p.shirt} stroke="#1C1917" strokeWidth="2.2" />
      <path d="M22 43 L28 48 L34 43" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.6" strokeLinejoin="round" />

      {/* Back Hair Bun for Priya / Guest2 */}
      {(p.style === 'priya' || p.style === 'guest2') && (
        <>
          <circle cx="41" cy="17" r="6.5" fill={p.hair} stroke="#1C1917" strokeWidth="1.8" />
          <path d="M36 15 L42 13" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {/* Face */}
      <circle cx="28" cy="27.5" r="13" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.2" />
      {/* Subtle Rosy Cheeks */}
      <circle cx="19.5" cy="30.5" r="2" fill="#FDA4AF" fillOpacity="0.55" />
      <circle cx="36.5" cy="30.5" r="2" fill="#FDA4AF" fillOpacity="0.55" />

      {/* Hair / Cap / Headband */}
      {p.style === 'amit' || p.style === 'guest3' ? (
        <>
          <path d="M15 23 C16 11, 40 11, 41 23 Z" fill="#1D4ED8" stroke="#1C1917" strokeWidth="2" />
          <path d="M13 23 L45 21" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="28" cy="14" r="1.8" fill="#FEF08A" />
        </>
      ) : p.style === 'golu' ? (
        <>
          {/* Energetic Spiky Hair + Sporty Headband */}
          <path
            d="M14 24 L17 13 L23 17 L28 10 L33 17 L39 13 L42 24 C36 20, 20 20, 14 24 Z"
            fill={p.hair}
            stroke="#1C1917"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M15.5 22.5 Q28 19.5 40.5 22.5" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <path
          d="M15 26 C15 13, 41 13, 41 26 C37 19, 20 19, 15 26 Z"
          fill={p.hair}
          stroke="#1C1917"
          strokeWidth="1.8"
        />
      )}

      {/* Eyes & Brows */}
      {p.style === 'priya' ? (
        <>
          {/* Cheeky Bluffer Raised Eyebrow + Sly Wink/Glance */}
          <path d="M20.5 23.5 L25.5 24.5" stroke="#1C1917" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M30.5 23.5 Q33 21.5 35.5 23" fill="none" stroke="#1C1917" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="23.5" cy="27.5" r="1.7" fill="#1C1917" />
          <circle cx="32.8" cy="27.5" r="1.7" fill="#1C1917" />
          {/* Playful Smirk */}
          <path d="M23.5 33.5 Q29 36.8 34.2 31.8" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : p.style === 'amit' ? (
        <>
          {/* Calm Serene Eyes */}
          <path d="M21 27.5 Q23.5 25.5 26 27.5" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 27.5 Q32.5 25.5 35 27.5" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
          <path d="M24 33.2 Q28 35.8 32 33.2" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="23.5" cy="27.5" r="1.8" fill="#1C1917" />
          <circle cx="32.5" cy="27.5" r="1.8" fill="#1C1917" />
          {/* Glasses for Golu & Guest1 */}
          {(p.style === 'golu' || p.style === 'guest1') && (
            <g fill="none" stroke="#1C1917" strokeWidth="1.6">
              <rect x="19" y="24.5" width="8.5" height="6" rx="2" />
              <rect x="28.5" y="24.5" width="8.5" height="6" rx="2" />
              <line x1="27.5" y1="27.5" x2="28.5" y2="27.5" />
            </g>
          )}
          {/* Energetic Grin */}
          <path
            d={p.style === 'golu' ? 'M22.5 32.8 Q28 38.5 33.5 32.8' : 'M23 33 Q28 37.5 33 33'}
            fill="none"
            stroke="#1C1917"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

/** Hand-Drawn Watercolor Swatch & Fallback Topic Icons + Watercolor Splash Badge for Custom Topics */
export function TopicIconSvg({
  iconKey,
  color = '#1C1917',
  label,
  className = 'w-9 h-9',
}: {
  iconKey: string;
  color?: string;
  label?: string;
  className?: string;
}) {
  switch (iconKey) {
    /* 1. FRUITS */
    case 'mango':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M27 11 C36 11, 40 21, 35 32 C31 41, 18 42, 13 35 C9 29, 14 21, 19 15 C21 12, 24 11, 27 11 Z"
            fill="#FBBF24"
            stroke="#1C1917"
            strokeWidth="2.5"
          />
          <path d="M26 11 Q28 6 33 6" fill="none" stroke="#1C1917" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M25 11 Q17 6 14 11 Q20 14 25 11 Z" fill="#22C55E" stroke="#1C1917" strokeWidth="2" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M24 15 C16 11, 9 18, 11 28 C13 37, 20 42, 24 39 C28 42, 35 37, 37 28 C39 18, 32 11, 24 15 Z"
            fill="#EF4444"
            stroke="#1C1917"
            strokeWidth="2.5"
          />
          <path d="M24 15 Q25 8 29 7" fill="none" stroke="#1C1917" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 13 Q18 7 15 11 Q19 14 24 13 Z" fill="#22C55E" stroke="#1C1917" strokeWidth="1.8" />
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M11 33 C17 39, 34 36, 39 16 C40 12, 36 9, 34 12 C30 23, 22 29, 12 28 C9 28, 8 31, 11 33 Z"
            fill="#FACC15"
            stroke="#1C1917"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M35 11 L38 7" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'orange':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="27" r="14" fill="#FB923C" stroke="#1C1917" strokeWidth="2.5" />
          <path d="M24 13 V8" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 12 Q32 7 35 12 Q29 15 24 12 Z" fill="#22C55E" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="19" cy="24" r="1.2" fill="#1C1917" />
          <circle cx="22" cy="29" r="1.2" fill="#1C1917" />
        </svg>
      );

    /* 2. INDIAN STREET FOOD */
    case 'pani-puri':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="34" rx="17" ry="6" fill="#E7E5E4" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="18" cy="26" r="8" fill="#F59E0B" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="30" cy="26" r="8" fill="#FBBF24" stroke="#1C1917" strokeWidth="2.2" />
          <ellipse cx="18" cy="23" rx="4" ry="2.2" fill="#10B981" stroke="#1C1917" strokeWidth="1.5" />
          <ellipse cx="30" cy="23" rx="4" ry="2.2" fill="#10B981" stroke="#1C1917" strokeWidth="1.5" />
        </svg>
      );
    case 'samosa':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M24 9 L40 36 C41 38, 39 40, 36 40 H12 C9 40, 7 38, 8 36 Z"
            fill="#F59E0B"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M13 35 Q24 31 35 35" fill="none" stroke="#92400E" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="22" cy="24" r="1.5" fill="#92400E" />
          <circle cx="27" cy="29" r="1.5" fill="#92400E" />
        </svg>
      );
    case 'vada-pav':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 21 C10 12, 38 12, 38 21 Z" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.4" />
          <ellipse cx="24" cy="26" rx="12" ry="5.5" fill="#D97706" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M11 30 H37 V36 C37 38, 35 39, 32 39 H16 C13 39, 11 38, 11 36 Z" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.4" />
          <path d="M34 25 Q42 22 43 17" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'jalebi':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none">
          <path
            d="M24 24 C24 20, 29 20, 29 24 C29 30, 19 31, 18 24 C17 15, 34 14, 35 25 C36 36, 13 39, 12 24 C11 11, 32 8, 38 16"
            stroke="#EA580C"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M24 24 C24 20, 29 20, 29 24 C29 30, 19 31, 18 24 C17 15, 34 14, 35 25 C36 36, 13 39, 12 24 C11 11, 32 8, 38 16"
            stroke="#1C1917"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );

    /* 3. ANIMALS */
    case 'tiger':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="13" cy="14" r="5" fill="#FB923C" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="35" cy="14" r="5" fill="#FB923C" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="24" cy="26" r="14" fill="#FB923C" stroke="#1C1917" strokeWidth="2.4" />
          <path d="M21 13 L24 18 L27 13" fill="none" stroke="#1C1917" strokeWidth="2.2" />
          <line x1="12" y1="24" x2="17" y2="25" stroke="#1C1917" strokeWidth="2" />
          <line x1="36" y1="24" x2="31" y2="25" stroke="#1C1917" strokeWidth="2" />
          <circle cx="19" cy="24" r="1.8" fill="#1C1917" />
          <circle cx="29" cy="24" r="1.8" fill="#1C1917" />
          <path d="M22 30 L24 32 L26 30 Z" fill="#1C1917" />
        </svg>
      );
    case 'peacock':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 31 C8 14, 40 14, 40 31 Z" fill="#10B981" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="15" cy="24" r="2.5" fill="#0284C7" />
          <circle cx="24" cy="19" r="2.5" fill="#0284C7" />
          <circle cx="33" cy="24" r="2.5" fill="#0284C7" />
          <path d="M24 39 C20 39, 19 32, 22 27 C23 24, 25 24, 26 27 C29 32, 28 39, 24 39 Z" fill="#0284C7" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="24" cy="25" r="4" fill="#0284C7" stroke="#1C1917" strokeWidth="2" />
          <path d="M27 25 L31 26 L27 27" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.2" />
        </svg>
      );
    case 'elephant':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="11" cy="25" rx="7" ry="10" fill="#94A3B8" stroke="#1C1917" strokeWidth="2.2" />
          <ellipse cx="37" cy="25" rx="7" ry="10" fill="#94A3B8" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="11" fill="#CBD5E1" stroke="#1C1917" strokeWidth="2.3" />
          <path d="M24 27 V38 C24 41, 29 41, 29 37" fill="none" stroke="#1C1917" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="22" r="1.7" fill="#1C1917" />
          <circle cx="28" cy="22" r="1.7" fill="#1C1917" />
        </svg>
      );
    case 'monkey':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="10" cy="24" r="5" fill="#B45309" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="38" cy="24" r="5" fill="#B45309" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="24" cy="25" r="13" fill="#B45309" stroke="#1C1917" strokeWidth="2.4" />
          <ellipse cx="24" cy="29" rx="9" ry="7" fill="#FDE6C4" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="20" cy="22" r="1.8" fill="#1C1917" />
          <circle cx="28" cy="22" r="1.8" fill="#1C1917" />
          <path d="M20 30 Q24 34 28 30" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    /* 4. COLORS (Lush Hand-Painted Watercolor Pigment Splashes + Brush-Tip Ink Outlines) */
    case 'color-red':
    case 'color-blue':
    case 'color-yellow':
    case 'color-green': {
      const palettes: Record<
        string,
        { main: string; deep: string; bloom: string; drop: string; bristle: string }
      > = {
        'color-red': {
          main: '#EF4444',
          deep: '#B91C1C',
          bloom: '#FCA5A5',
          drop: '#DC2626',
          bristle: '#991B1B',
        },
        'color-blue': {
          main: '#3B82F6',
          deep: '#1D4ED8',
          bloom: '#93C5FD',
          drop: '#2563EB',
          bristle: '#1E40AF',
        },
        'color-yellow': {
          main: '#FACC15',
          deep: '#D97706',
          bloom: '#FEF08A',
          drop: '#EAB308',
          bristle: '#B45309',
        },
        'color-green': {
          main: '#22C55E',
          deep: '#15803D',
          bloom: '#86EFAC',
          drop: '#16A34A',
          bristle: '#166534',
        },
      };
      const p = palettes[iconKey] ?? palettes['color-red'];
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Outer soft translucent watercolor halo */}
          <path
            d="M32 9 C42 8, 52 15, 53 26 C58 32, 54 46, 44 49 C39 56, 23 56, 17 48 C9 44, 7 31, 14 23 C15 13, 23 9, 32 9 Z"
            fill={p.bloom}
            fillOpacity="0.62"
          />
          {/* Rich inner watercolor pigment body with charcoal ink contour */}
          <path
            d="M31 12 C40 11, 48 18, 49 27 C53 33, 49 44, 41 46 C36 52, 24 52, 19 45 C12 42, 11 31, 16 24 C18 16, 24 12, 31 12 Z"
            fill={p.main}
            fillOpacity="0.88"
            stroke="#1C1917"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Wet-on-wet pooled darker edge wash */}
          <path
            d="M44 26 C49 32, 46 42, 39 44 C35 49, 25 49, 21 44 C28 45, 39 42, 43 34 C44 31, 44 28, 44 26 Z"
            fill={p.deep}
            fillOpacity="0.45"
          />
          {/* Delicate watercolor splatter droplets */}
          <circle cx="10" cy="17" r="3" fill={p.drop} stroke="#1C1917" strokeWidth="1.6" />
          <circle cx="54" cy="14" r="2.2" fill={p.main} stroke="#1C1917" strokeWidth="1.4" />
          <circle cx="55" cy="48" r="2.8" fill={p.drop} stroke="#1C1917" strokeWidth="1.5" />
          <circle cx="13" cy="52" r="1.9" fill={p.bloom} stroke="#1C1917" strokeWidth="1.3" />
          {/* Paper gleam highlight */}
          <path
            d="M21 24 C23 19, 28 17, 33 18"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.78"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="30" r="2" fill="#FFFFFF" fillOpacity="0.7" />
          {/* Color-blind accessible distinct center shape emblem (Red=Flame, Blue=Wave, Yellow=Sun, Green=Leaf) */}
          {iconKey === 'color-red' && (
            <path
              data-color-shape="flame"
              d="M31 19 C35 24, 38 28, 36 35 C35 39, 27 40, 25 35 C23 30, 26 26, 28 24 C28 27, 30 28, 31 26 C32 23, 31 21, 31 19 Z"
              fill="#FFFDF7"
              fillOpacity="0.92"
              stroke="#1C1917"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          )}
          {iconKey === 'color-blue' && (
            <g data-color-shape="wave">
              <path
                d="M20 27 Q25 22 30 27 T40 27"
                fill="none"
                stroke="#FFFDF7"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M20 34 Q25 29 30 34 T40 34"
                fill="none"
                stroke="#FFFDF7"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          )}
          {iconKey === 'color-yellow' && (
            <g data-color-shape="sun">
              <circle
                cx="31"
                cy="30"
                r="5.5"
                fill="#FFFDF7"
                fillOpacity="0.94"
                stroke="#1C1917"
                strokeWidth="1.6"
              />
              <path
                d="M31 20 L31 22.5 M31 37.5 L31 40 M21 30 L23.5 30 M38.5 30 L41 30 M24 23 L25.8 24.8 M36.2 35.2 L38 37 M38 23 L36.2 24.8 M25.8 35.2 L24 37"
                stroke="#1C1917"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          )}
          {iconKey === 'color-green' && (
            <g data-color-shape="leaf">
              <path
                d="M23 36 C23 26, 31 20, 39 21 C39 30, 33 37, 23 36 Z"
                fill="#FFFDF7"
                fillOpacity="0.92"
                stroke="#1C1917"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M24 35 Q31 29 37 22"
                fill="none"
                stroke="#15803D"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          )}
          {/* Tiny angled wooden paintbrush accent dabbing bottom-right */}
          <g transform="translate(39 39) rotate(-35)">
            <path
              d="M0 0 C3 -3, 7 -3, 10 0 C8 3, 4 4, 0 0 Z"
              fill={p.bristle}
              stroke="#1C1917"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect
              x="9"
              y="-2.4"
              width="4.5"
              height="4.8"
              rx="0.8"
              fill="#E5E7EB"
              stroke="#1C1917"
              strokeWidth="1.5"
            />
            <path
              d="M13.5 -2.2 L24 -1.2 L24 1.2 L13.5 2.2 Z"
              fill="#D97706"
              stroke="#1C1917"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );
    }

    /* 5. SPORTS */
    case 'cricket':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M31 7 L39 15 L20 34 L12 26 Z"
            fill="#FDE68A"
            stroke="#1C1917"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line x1="16" y1="30" x2="9" y2="37" stroke="#1C1917" strokeWidth="4" strokeLinecap="round" />
          <circle cx="34" cy="34" r="6" fill="#DC2626" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M30 31 Q34 34 38 37" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="2 2" />
        </svg>
      );
    case 'kabaddi':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="12" r="5" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M12 24 L24 19 L36 22" fill="none" stroke="#EA580C" strokeWidth="4" strokeLinecap="round" />
          <path d="M24 19 L22 31 L14 40 M22 31 L32 39" fill="none" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
          <line x1="6" y1="42" x2="42" y2="42" stroke="#1C1917" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
      );
    case 'football':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.5" />
          <polygon points="24,16 31,21 28,29 20,29 17,21" fill="#1C1917" />
          <line x1="24" y1="16" x2="24" y2="9" stroke="#1C1917" strokeWidth="2" />
          <line x1="31" y1="21" x2="38" y2="18" stroke="#1C1917" strokeWidth="2" />
          <line x1="17" y1="21" x2="10" y2="18" stroke="#1C1917" strokeWidth="2" />
          <line x1="28" y1="29" x2="33" y2="36" stroke="#1C1917" strokeWidth="2" />
          <line x1="20" y1="29" x2="15" y2="36" stroke="#1C1917" strokeWidth="2" />
        </svg>
      );
    case 'badminton':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 11 L33 11 L28 31 L20 31 Z" fill="#E0F2FE" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="21" y1="11" x2="22" y2="31" stroke="#1C1917" strokeWidth="1.6" />
          <line x1="27" y1="11" x2="26" y2="31" stroke="#1C1917" strokeWidth="1.6" />
          <path d="M18 31 H30 C30 37, 27 40, 24 40 C21 40, 18 37, 18 31 Z" fill="#EF4444" stroke="#1C1917" strokeWidth="2.2" />
        </svg>
      );

    /* 6. RETRO SCHOOL */
    case 'chalk':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="10" y="25" width="28" height="10" rx="2" transform="rotate(-24 24 30)" fill="#F8FAFC" stroke="#1C1917" strokeWidth="2.4" />
          <path d="M10 38 Q18 34 25 38 T40 36" fill="none" stroke="#64748B" strokeWidth="2.2" strokeDasharray="3 3" strokeLinecap="round" />
        </svg>
      );
    case 'tiffin':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 14 V10 C16 7, 32 7, 32 10 V14" fill="none" stroke="#1C1917" strokeWidth="2.4" />
          <rect x="12" y="14" width="24" height="8" rx="1.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="12" y="22" width="24" height="8" rx="1.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="12" y="30" width="24" height="9" rx="1.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="2.2" />
          <line x1="10" y1="14" x2="10" y2="39" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="38" y1="14" x2="38" y2="39" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'slam-book':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="8" width="26" height="32" rx="2" fill="#FBCFE8" stroke="#1C1917" strokeWidth="2.4" />
          <line x1="16" y1="8" x2="16" y2="40" stroke="#1C1917" strokeWidth="2" />
          <path d="M27 21 C27 18, 22 18, 22 22 C22 26, 27 29, 27 29 C27 29, 32 26, 32 22 C32 18, 27 18, 27 21 Z" fill="#DB2777" stroke="#1C1917" strokeWidth="1.6" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="12" r="4" fill="#93C5FD" stroke="#1C1917" strokeWidth="2.2" />
          <line x1="24" y1="6" x2="24" y2="8" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="22" y1="16" x2="13" y2="40" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="26" y1="16" x2="35" y2="40" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 28 Q24 32 32 28" fill="none" stroke="#1C1917" strokeWidth="2" />
        </svg>
      );

    /* 7. BOLLYWOOD CLASSICS (100% Generic Cinema Icons) */
    case 'film-reel':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="33" rx="25" ry="23" fill="#FCA5A5" fillOpacity="0.28" />
          <path d="M18 48 Q34 55 54 47" fill="none" stroke="#1C1917" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M20 48 Q34 54 52 47" fill="none" stroke="#FEF3C7" strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round" />
          <circle cx="30" cy="30" r="18" fill="#FEE2E2" stroke="#1C1917" strokeWidth="2.6" />
          <circle cx="30" cy="30" r="14" fill="#DC2626" fillOpacity="0.82" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="30" cy="21" r="3.4" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.7" />
          <circle cx="30" cy="39" r="3.4" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.7" />
          <circle cx="21" cy="30" r="3.4" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.7" />
          <circle cx="39" cy="30" r="3.4" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.7" />
          <circle cx="30" cy="30" r="3.2" fill="#FDE68A" stroke="#1C1917" strokeWidth="1.8" />
        </svg>
      );
    case 'clapperboard':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="35" rx="25" ry="21" fill="#FDE68A" fillOpacity="0.32" />
          {/* Hinged top clapper arm */}
          <g transform="rotate(-14 14 25)">
            <rect x="12" y="15" width="38" height="9" rx="2" fill="#1C1917" stroke="#1C1917" strokeWidth="2.2" />
            <path d="M17 15 L22 24 H27 L22 15 Z M31 15 L36 24 H41 L36 15 Z M44 15 L48 24 H50 V15 Z" fill="#FFFDF7" />
          </g>
          {/* Main slate board */}
          <rect x="12" y="25" width="40" height="26" rx="3" fill="#292524" stroke="#1C1917" strokeWidth="2.6" />
          <rect x="12" y="25" width="40" height="7" fill="#D97706" stroke="#1C1917" strokeWidth="2" />
          <path d="M18 25 L23 32 M28 25 L33 32 M38 25 L43 32" stroke="#1C1917" strokeWidth="2.2" />
          <line x1="18" y1="39" x2="46" y2="39" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
          <line x1="18" y1="45" x2="36" y2="45" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'popcorn':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="24" ry="23" fill="#A7F3D0" fillOpacity="0.28" />
          {/* Puffy golden popcorn kernels */}
          <circle cx="23" cy="22" r="6" fill="#FEF08A" stroke="#1C1917" strokeWidth="2.1" />
          <circle cx="32" cy="17" r="6.5" fill="#FDE047" stroke="#1C1917" strokeWidth="2.1" />
          <circle cx="41" cy="22" r="6" fill="#FEF08A" stroke="#1C1917" strokeWidth="2.1" />
          <circle cx="27" cy="25" r="5.5" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2" />
          <circle cx="37" cy="25" r="5.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="2" />
          {/* Striped cinema bucket */}
          <path d="M16 27 H48 L43 53 H21 Z" fill="#FFFDF7" stroke="#1C1917" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 27 L24 53 M32 27 V53 M43 27 L40 53" stroke="#DC2626" strokeWidth="4.2" strokeLinecap="butt" />
          <path d="M16 27 H48 L43 53 H21 Z" fill="none" stroke="#1C1917" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    case 'spotlight':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Glowing watercolor light cone */}
          <path d="M29 22 L56 12 L56 44 L29 31 Z" fill="#FDE047" fillOpacity="0.45" />
          <path d="M29 24 L54 17 L54 38 L29 30 Z" fill="#93C5FD" fillOpacity="0.28" />
          {/* Tripod legs */}
          <path d="M22 36 L14 54 M22 36 L22 55 M22 36 L30 54" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
          {/* Lamp housing */}
          <path d="M11 21 H26 L31 17 V35 L26 31 H11 Z" fill="#2563EB" stroke="#1C1917" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="19" cy="26" r="2.8" fill="#BFDBFE" stroke="#1C1917" strokeWidth="1.6" />
          {/* Tiny star burst in beam */}
          <path d="M47 22 L48.5 25.5 L52 27 L48.5 28.5 L47 32 L45.5 28.5 L42 27 L45.5 25.5 Z" fill="#FACC15" stroke="#1C1917" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );

    /* 8. TECH & CODE (100% Generic Everyday Tech Icons) */
    case 'laptop':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="25" ry="21" fill="#BFDBFE" fillOpacity="0.36" />
          {/* Screen lid */}
          <rect x="13" y="15" width="38" height="25" rx="3" fill="#1E293B" stroke="#1C1917" strokeWidth="2.6" />
          <rect x="17" y="19" width="30" height="17" rx="1.5" fill="#E0F2FE" stroke="#1C1917" strokeWidth="1.6" />
          {/* Sketched code bars on screen */}
          <line x1="21" y1="24" x2="34" y2="24" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="21" y1="29" x2="41" y2="29" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="21" y1="33" x2="30" y2="33" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          {/* Keyboard deck */}
          <path d="M8 42 H56 L52 49 H12 Z" fill="#E7E5E4" stroke="#1C1917" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="26" y1="45.5" x2="38" y2="45.5" stroke="#57534E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'code':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="32" rx="24" ry="22" fill="#A7F3D0" fillOpacity="0.34" />
          <rect x="11" y="14" width="42" height="36" rx="6" fill="#FFFDF7" stroke="#1C1917" strokeWidth="2.6" />
          <rect x="11" y="14" width="42" height="9" rx="4" fill="#D1FAE5" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="17" cy="18.5" r="1.7" fill="#DC2626" />
          <circle cx="22.5" cy="18.5" r="1.7" fill="#D97706" />
          <circle cx="28" cy="18.5" r="1.7" fill="#059669" />
          <path d="M24 31 L17 37 L24 43" fill="none" stroke="#059669" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 31 L47 37 L40 43" fill="none" stroke="#059669" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="35" y1="29" x2="29" y2="45" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'robot':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="24" ry="22" fill="#FECACA" fillOpacity="0.3" />
          {/* Antenna */}
          <line x1="32" y1="11" x2="32" y2="19" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="9.5" r="3.2" fill="#DC2626" stroke="#1C1917" strokeWidth="1.8" />
          {/* Side ear bolts */}
          <rect x="10" y="27" width="5" height="10" rx="1.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="2" />
          <rect x="49" y="27" width="5" height="10" rx="1.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="2" />
          {/* Robot head */}
          <rect x="15" y="19" width="34" height="28" rx="6" fill="#FEE2E2" stroke="#1C1917" strokeWidth="2.6" />
          {/* Visor & eyes */}
          <rect x="20" y="25" width="24" height="10" rx="4" fill="#1C1917" />
          <circle cx="26.5" cy="30" r="2.6" fill="#38BDF8" />
          <circle cx="37.5" cy="30" r="2.6" fill="#38BDF8" />
          {/* Smile grill */}
          <rect x="23" y="39" width="18" height="4.5" rx="2" fill="#FFFDF7" stroke="#1C1917" strokeWidth="1.6" />
          <line x1="29" y1="39" x2="29" y2="43.5" stroke="#1C1917" strokeWidth="1.5" />
          <line x1="35" y1="39" x2="35" y2="43.5" stroke="#1C1917" strokeWidth="1.5" />
          {/* Neck base */}
          <rect x="25" y="47" width="14" height="6" rx="2" fill="#94A3B8" stroke="#1C1917" strokeWidth="2.2" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="33" rx="24" ry="23" fill="#FDE68A" fillOpacity="0.32" />
          {/* Fins */}
          <path d="M24 37 L15 45 L24 44 Z" fill="#DC2626" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M40 37 L49 45 L40 44 Z" fill="#DC2626" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Exhaust flame */}
          <path d="M27 45 L32 56 L37 45 Z" fill="#F97316" stroke="#1C1917" strokeWidth="2" strokeLinejoin="round" />
          <path d="M29.5 45 L32 51.5 L34.5 45 Z" fill="#FDE047" />
          {/* Rocket body */}
          <path
            d="M32 9 C40 16, 43 29, 40 44 H24 C21 29, 24 16, 32 9 Z"
            fill="#FFFDF7"
            stroke="#1C1917"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Nose cone highlight */}
          <path d="M32 9 C36 13, 38.5 17, 39.5 21 H24.5 C25.5 17, 28 13, 32 9 Z" fill="#D97706" stroke="#1C1917" strokeWidth="2" strokeLinejoin="round" />
          {/* Porthole */}
          <circle cx="32" cy="30" r="4.8" fill="#93C5FD" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="30.5" cy="28.5" r="1.3" fill="#FFFFFF" />
        </svg>
      );

    /* CUSTOM TOPIC HAND-DRAWN WATERCOLOR INK-SPLASH INITIALS BADGE */
    default: {
      const initials = getCustomItemInitials(label);
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Organic soft watercolor outer bloom */}
          <path
            d="M32 7 C43 6, 53 14, 54 25 C58 32, 54 46, 44 50 C38 57, 23 57, 17 49 C9 45, 7 31, 13 23 C15 13, 22 8, 32 7 Z"
            fill={color}
            fillOpacity="0.24"
          />
          {/* Inner watercolor wash blob with hand-sketched charcoal ink ring */}
          <path
            d="M32 11 C41 11, 49 17, 50 26 C53 33, 49 44, 41 47 C36 53, 24 53, 19 46 C12 43, 11 32, 16 25 C17 16, 24 11, 32 11 Z"
            fill={color}
            fillOpacity="0.34"
            stroke="#1C1917"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Subtle inner dashed notebook ring */}
          <circle
            cx="32"
            cy="32"
            r="16.5"
            fill="#FFFDF7"
            fillOpacity="0.72"
            stroke={color}
            strokeWidth="1.7"
            strokeDasharray="4 3"
          />
          {/* Watercolor splatter accents */}
          <circle cx="11" cy="16" r="2.6" fill={color} fillOpacity="0.78" stroke="#1C1917" strokeWidth="1.3" />
          <circle cx="54" cy="48" r="2.4" fill={color} fillOpacity="0.78" stroke="#1C1917" strokeWidth="1.3" />
          {/* Tiny corner hand-drawn star flourish */}
          <path
            d="M52 10 L53.4 13.6 L57 14.3 L54.2 16.8 L54.9 20.5 L52 18.6 L49.1 20.5 L49.8 16.8 L47 14.3 L50.6 13.6 Z"
            fill="#FACC15"
            stroke="#1C1917"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Bold stylized hand-drawn initials */}
          <text
            x="32"
            y="38.5"
            textAnchor="middle"
            className="font-display"
            fontSize={initials.length > 1 ? '18' : '21'}
            fill="#1C1917"
            stroke="#FFFDF7"
            strokeWidth="3.2"
            paintOrder="stroke fill"
            letterSpacing="0.5"
          >
            {initials}
          </text>
        </svg>
      );
    }
  }
}

/** Subtle Low-Opacity Hand-Drawn Pencil Margin Doodles for Portion 1 Home Screen */
export function HomeMarginDoodles({
  deskTheme,
}: {
  deskTheme: string;
}) {
  const strokeColor =
    deskTheme === 'chalkboard'
      ? '#14532D'
      : deskTheme === 'midnight'
        ? '#1E1B4B'
        : deskTheme === 'graph'
          ? '#0F4C81'
          : '#1C1917';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Top-Right Tiny Paper Airplane */}
      <svg
        viewBox="0 0 92 64"
        className="absolute top-[11%] right-[3.5%] sm:right-[5%] w-14 h-10 sm:w-20 sm:h-14 opacity-[0.14]"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 38 L80 12 L52 50 L42 36 L14 38 Z" />
        <path d="M80 12 L42 36" />
        <path d="M6 52 Q16 48 22 44" strokeDasharray="3 4" />
      </svg>

      {/* Top-Left Small Hand-Drawn Star */}
      <svg
        viewBox="0 0 48 48"
        className="absolute top-[17%] left-[8%] sm:left-[9%] w-7 h-7 sm:w-9 sm:h-9 opacity-[0.14]"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 6 L28.5 18 L41 19.5 L31 28 L34 40 L24 33.5 L14 40 L17 28 L7 19.5 L19.5 18 Z" />
      </svg>

      {/* Lower-Right Small Star */}
      <svg
        viewBox="0 0 48 48"
        className="absolute bottom-[18%] right-[5%] sm:right-[7%] w-6 h-6 sm:w-8 sm:h-8 opacity-[0.14]"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 8 L27.5 19 L39 20.5 L30 28 L32.5 39 L24 33 L15.5 39 L18 28 L9 20.5 L20.5 19 Z" />
      </svg>

      {/* Sketchy Curved Arrow Pointing Subtly Toward the Preview Cards */}
      <svg
        viewBox="0 0 84 72"
        className="hidden sm:block absolute top-[41%] left-[7.5%] w-16 h-14 opacity-[0.14]"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 10 C10 38, 30 56, 68 50" strokeDasharray="5 4" />
        <path d="M58 42 L71 50 L60 59" />
      </svg>
    </div>
  );
}

/** Sketchy Center "PASS CLOCKWISE" / "REVERSE BENCH" Ring for Active Match Table */
export function ClockwisePassRingSvg({
  active = false,
  urgent = false,
  reverseBench = false,
  className = 'w-32 h-32 sm:w-40 sm:h-40',
}: {
  active?: boolean;
  urgent?: boolean;
  reverseBench?: boolean;
  className?: string;
}) {
  const strokeColor = urgent
    ? '#DC2626'
    : reverseBench
      ? '#B45309'
      : active
        ? '#B91C1C'
        : '#57534E';
  return (
    <svg viewBox="0 0 180 180" className={className} aria-hidden="true" fill="none">
      {/* Subtle outer sketch ring */}
      <circle
        cx="90"
        cy="90"
        r="74"
        stroke={strokeColor}
        strokeOpacity={urgent ? 0.55 : reverseBench ? 0.52 : active ? 0.42 : 0.28}
        strokeWidth="2.4"
        strokeDasharray="7 6"
      />
      <circle
        cx="90"
        cy="90"
        r="64"
        stroke={strokeColor}
        strokeOpacity={0.14}
        strokeWidth="1.4"
      />
      {reverseBench ? (
        /* 4 Counter-Clockwise Arrowheads at 12, 3, 6, 9 o'clock */
        <>
          <path d="M93 10 L84 16 L93 22" stroke={strokeColor} strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M170 93 L164 84 L158 93" stroke={strokeColor} strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M87 170 L96 164 L87 158" stroke={strokeColor} strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 87 L16 96 L22 87" stroke={strokeColor} strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        /* 4 Clockwise Arrowheads at 12, 3, 6, 9 o'clock */
        <>
          <path d="M87 10 L96 16 L87 22" stroke={strokeColor} strokeOpacity="0.65" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M170 87 L164 96 L158 87" stroke={strokeColor} strokeOpacity="0.65" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M93 170 L84 164 L93 158" stroke={strokeColor} strokeOpacity="0.65" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 93 L16 84 L22 93" stroke={strokeColor} strokeOpacity="0.65" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {/* Curved Top/Bottom Labels */}
      <defs>
        <path id="cw-top-arc" d="M 32,90 A 58,58 0 0,1 148,90" />
        <path id="cw-bot-arc" d="M 148,90 A 58,58 0 0,1 32,90" />
      </defs>
      <text
        className="font-mono"
        fontSize="8.8"
        fontWeight="700"
        fill={strokeColor}
        fillOpacity="0.74"
        letterSpacing="2.1"
      >
        <textPath href="#cw-top-arc" startOffset="50%" textAnchor="middle">
          {reverseBench ? 'REVERSE BENCH · CCW' : 'PASS CLOCKWISE'}
        </textPath>
      </text>
    </svg>
  );
}

/** Hand-Drawn Red/Gold Rubber-Stamp Artwork for Teacher's Stamp Book (16 Stamps) */
export function StampIconSvg({
  stampId,
  ink,
  unlocked,
  className = 'w-14 h-14',
}: {
  stampId: string;
  ink: 'crimson' | 'gold';
  unlocked: boolean;
  className?: string;
}) {
  const stroke = unlocked ? (ink === 'gold' ? '#B45309' : '#B91C1C') : '#A8A29E';
  const fill = unlocked ? (ink === 'gold' ? '#FEF3C7' : '#FEE2E2') : '#F5F5F4';

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <circle
        cx="32"
        cy="32"
        r="28"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.8"
        strokeDasharray={unlocked ? undefined : '5 4'}
      />
      <circle
        cx="32"
        cy="32"
        r="23"
        stroke={stroke}
        strokeWidth="1.3"
        strokeDasharray="3 2.5"
        strokeOpacity={unlocked ? 0.8 : 0.55}
      />
      {stampId === 'first_thap' && (
        <path
          d="M22 36 V22 C22 19 26 19 26 22 V28 M26 22 C26 18 31 18 31 22 V28 M31 22 C31 18 36 18 36 22 V29 M36 24 C36 21 41 21 41 25 V37 C41 44 36 47 31 47 C25 47 22 43 22 36 Z"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {stampId === 'bluff_master' && (
        <>
          <path d="M18 28 Q24 22 30 28" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="41" cy="27" r="2.6" fill={stroke} />
          <path d="M22 38 Q32 45 43 35" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {stampId === 'three_win_streak' && (
        <path
          d="M32 15 C38 23, 44 28, 42 38 C41 44, 36 48, 32 48 C26 48, 21 43, 22 36 C23 31, 27 28, 28 24 C29 29, 34 27, 32 15 Z"
          fill={unlocked ? stroke : 'none'}
          fillOpacity={unlocked ? 0.18 : 0}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {stampId === 'speed_demon' && (
        <path
          d="M35 14 L21 34 H31 L27 50 L43 29 H33 Z"
          fill={unlocked ? stroke : 'none'}
          fillOpacity={unlocked ? 0.18 : 0}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {stampId === 'topic_explorer' && (
        <>
          <circle cx="32" cy="32" r="13" stroke={stroke} strokeWidth="2.3" />
          <path d="M32 19 V45 M19 32 H45" stroke={stroke} strokeWidth="1.8" />
          <path d="M25 22 Q32 32 25 42 M39 22 Q32 32 39 42" stroke={stroke} strokeWidth="1.6" />
        </>
      )}
      {stampId === 'clean_sweep' && (
        <path
          d="M18 42 L21 23 L29 31 L32 19 L35 31 L43 23 L46 42 Z"
          fill={unlocked ? stroke : 'none'}
          fillOpacity={unlocked ? 0.18 : 0}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {stampId === 'bluffed_amit' && (
        <>
          {/* Calm eyeglasses + exclamation spark */}
          <rect x="17" y="26" width="12" height="9" rx="2" stroke={stroke} strokeWidth="2.3" />
          <rect x="35" y="26" width="12" height="9" rx="2" stroke={stroke} strokeWidth="2.3" />
          <path d="M29 30 H35" stroke={stroke} strokeWidth="2.2" />
          <path d="M32 15 V21" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 43 Q32 39 40 43" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {stampId === 'bluffed_priya' && (
        <>
          {/* Smirking mask / twin stars */}
          <path d="M18 24 Q32 18 46 24 L43 39 Q32 46 21 39 Z" stroke={stroke} strokeWidth="2.3" />
          <path d="M23 30 L28 28 M36 28 L41 30" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 36 Q32 40 38 36" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {stampId === 'bluffed_golu' && (
        <>
          {/* Speedy spiral + bait hook */}
          <path d="M20 26 H40 M17 33 H35" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M38 19 V39 C38 44 30 44 30 39" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27 40 L30 37 L33 40" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {stampId === 'sub_300_reflex' && (
        <>
          {/* Stopwatch with lightning */}
          <circle cx="32" cy="34" r="12" stroke={stroke} strokeWidth="2.3" />
          <path d="M28 18 H36 M32 18 V22" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M34 27 L28 35 H33 L30 41" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {stampId === 'five_win_streak' && (
        <>
          {/* 5-point star + Roman V */}
          <path
            d="M32 14 L36.5 25 L48 26 L39.5 34 L42 45 L32 39 L22 45 L24.5 34 L16 26 L27.5 25 Z"
            fill={unlocked ? stroke : 'none'}
            fillOpacity={unlocked ? 0.18 : 0}
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M28 27 L32 36 L36 27" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {stampId === 'house_rules_chaos' && (
        <>
          {/* Counter-clockwise swirl + bell */}
          <path d="M22 25 A12 12 0 1 1 20 36" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 21 L22 26 L27 23" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="3.5" fill={stroke} />
        </>
      )}
      {stampId === 'all_topics_played' && (
        <>
          {/* Stack of 4 notebook chits + star */}
          <rect x="20" y="22" width="18" height="22" rx="2.5" stroke={stroke} strokeWidth="2.2" />
          <path d="M25 18 H43 V39" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M25 29 H33 M25 35 H33" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
      {stampId === 'rush_champion' && (
        <>
          {/* Twin fast arrows */}
          <path d="M17 26 H39 L33 20 M39 26 L33 32" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M23 38 H45 L39 32 M45 38 L39 44" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {stampId === 'teacher_survived' && (
        <>
          {/* Chalkboard ruler / shhh finger + checkmark */}
          <path d="M21 34 L28 41 L44 23" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="23" r="2.2" fill={stroke} />
        </>
      )}
      {stampId === 'notebook_legend' && (
        <>
          {/* Trophy cup + A+ */}
          <path d="M22 20 H42 V29 C42 35 37 39 32 39 C27 39 22 35 22 29 Z" stroke={stroke} strokeWidth="2.3" />
          <path d="M32 39 V45 M25 45 H39" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 23 H18 V28 C18 30 20 31 22 31 M42 23 H46 V28 C46 30 44 31 42 31" stroke={stroke} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

