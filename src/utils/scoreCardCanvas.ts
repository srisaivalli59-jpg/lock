import { formatDurationMs } from '../game/soloStorage';
import type { ClientGameView } from '../game/types';
import type { PlayerProfile } from './themeStorage';

export interface ScoreCardPayload {
  view: ClientGameView;
  playerProfile: PlayerProfile;
  playerLevel: number;
  winStreak: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Dynamically renders a crisp 1080x1350 notebook-styled "Rough-Copy Score Card"
 * onto an offscreen HTML5 canvas and returns a PNG Blob.
 */
export async function renderRoughCopyScoreCardBlob(
  payload: ScoreCardPayload
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const { view, playerProfile, playerLevel, winStreak } = payload;
  const width = 1080;
  const height = 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Warm Cream Ruled Notebook Paper Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#FDFBF5');
  bgGrad.addColorStop(1, '#EFE8D5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Horizontal blue-gray ruled lines every 44px
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.24)';
  ctx.lineWidth = 2;
  for (let y = 130; y < height - 50; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Double vertical crimson margin line (x = 112 and x = 120)
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(112, 0);
  ctx.lineTo(112, height);
  ctx.moveTo(120, 0);
  ctx.lineTo(120, height);
  ctx.stroke();

  // Outer charcoal notebook border
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  // 2. Top Sticky-Note Banner: "LOCK! · 16 Parchi Thap"
  ctx.save();
  drawRoundedRect(ctx, 156, 62, 780, 174, 24);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  ctx.fillStyle = '#1C1917';
  ctx.font = "900 76px 'Permanent Marker', 'Space Grotesk', sans-serif";
  ctx.fillText('LOCK!', 198, 152);

  ctx.fillStyle = '#B91C1C';
  ctx.font = "700 28px 'IBM Plex Mono', monospace";
  ctx.fillText('16 PARCHI THAP · ROUGH-COPY SCORE CARD', 198, 202);
  ctx.restore();

  // 3. Player Identity Strip (Avatar Badge + Bench Title + Level)
  const mySeat = view.seats[view.viewerSeat];
  const sortedSeats = [...view.seats].sort((a, b) => b.score - a.score);
  const myRank =
    view.mode === 'solo'
      ? 1
      : Math.max(1, sortedSeats.findIndex((s) => s.seatIndex === view.viewerSeat) + 1);

  drawRoundedRect(ctx, 156, 266, 780, 118, 22);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  // Avatar circle badge
  ctx.beginPath();
  ctx.arc(222, 325, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  ctx.fillStyle = '#1C1917';
  ctx.font = "700 28px 'Space Grotesk', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(playerProfile.avatarId.slice(0, 2).toUpperCase(), 222, 335);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#1C1917';
  ctx.font = "700 34px 'Space Grotesk', sans-serif";
  ctx.fillText(
    `${mySeat?.name || 'You'} · ${playerProfile.benchTitle}`,
    280,
    318
  );

  ctx.fillStyle = '#57534E';
  ctx.font = "600 24px 'IBM Plex Mono', monospace";
  ctx.fillText(
    `Lv.${playerLevel} · Topic: ${view.topic.title} · ${
      view.passingMode === 'classic' ? 'Classic Relay' : '2.0s Rush'
    }`,
    280,
    356
  );

  // 4. Red-Ink Teacher Grade Stamp (Tilted in Top-Right of Podium Card)
  const grade =
    myRank === 1 ? 'A+' : myRank === 2 ? 'A' : myRank === 3 ? 'B+' : 'B';
  const gradeNote =
    myRank === 1
      ? 'BENCH CHAMPION!'
      : myRank === 2
        ? 'SHARP REFLEX!'
        : myRank === 3
          ? 'GOOD EFFORT!'
          : 'KEEP PRACTICING!';

  // 5. Final Podium Ranking Box (1st–4th)
  drawRoundedRect(ctx, 156, 418, 780, 480, 24);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  ctx.fillStyle = '#1C1917';
  ctx.font = "700 30px 'Space Grotesk', sans-serif";
  ctx.fillText(
    view.mode === 'solo' ? 'SOLO 5-ROUND SPEED-RUN' : 'FINAL CLASSROOM STANDINGS',
    192,
    472
  );

  if (view.mode === 'solo') {
    ctx.fillStyle = '#B91C1C';
    ctx.font = "700 64px 'IBM Plex Mono', monospace";
    ctx.fillText(`Total Time: ${formatDurationMs(view.soloTotalMs)}`, 192, 575);

    ctx.fillStyle = '#1C1917';
    ctx.font = "600 32px 'Shantell Sans', cursive";
    ctx.fillText(
      `False Locks: ${view.soloFalseLocks} · Rounds Completed: ${view.totalRounds}`,
      192,
      645
    );
  } else {
    sortedSeats.forEach((seat, idx) => {
      const rowY = 505 + idx * 90;
      const isViewer = seat.seatIndex === view.viewerSeat;

      drawRoundedRect(ctx, 188, rowY, 716, 74, 16);
      ctx.fillStyle = isViewer ? '#FEF3C7' : '#FAF6EA';
      ctx.fill();
      ctx.lineWidth = isViewer ? 3.5 : 2;
      ctx.strokeStyle = '#1C1917';
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? '#B91C1C' : '#1C1917';
      ctx.font = "700 32px 'IBM Plex Mono', monospace";
      ctx.fillText(`#${idx + 1}`, 214, rowY + 48);

      ctx.fillStyle = '#1C1917';
      ctx.font = "700 32px 'Shantell Sans', sans-serif";
      const displayName =
        isViewer && seat.name.toLowerCase() !== 'you'
          ? `${seat.name} (You)`
          : seat.name;
      ctx.fillText(displayName, 290, rowY + 48);

      ctx.textAlign = 'right';
      ctx.font = "700 32px 'IBM Plex Mono', monospace";
      ctx.fillText(`${seat.score} pts`, 874, rowY + 48);
      ctx.textAlign = 'left';
    });
  }

  // Draw Tilted Teacher Grade Stamp
  ctx.save();
  ctx.translate(825, 455);
  ctx.rotate((-11 * Math.PI) / 180);
  drawRoundedRect(ctx, -95, -52, 190, 104, 18);
  ctx.fillStyle = 'rgba(254, 242, 242, 0.94)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#B91C1C';
  ctx.stroke();

  ctx.fillStyle = '#B91C1C';
  ctx.textAlign = 'center';
  ctx.font = "900 46px 'Permanent Marker', sans-serif";
  ctx.fillText(`GRADE ${grade}`, 0, 2);
  ctx.font = "700 16px 'IBM Plex Mono', monospace";
  ctx.fillText(gradeNote, 0, 32);
  ctx.restore();

  // 6. Key Match Stats Grid (Fastest Slap, Bluffs Landed, Topic Played, Win Streak)
  const statBoxes = [
    {
      label: 'FASTEST SLAP',
      value:
        mySeat?.fastestSlapMs !== null && mySeat?.fastestSlapMs !== undefined
          ? `${mySeat.fastestSlapMs}ms`
          : '—',
    },
    {
      label: 'BLUFFS LANDED',
      value: `${mySeat?.bluffsLanded ?? 0}`,
    },
    {
      label: 'TOPIC PACK',
      value: view.topic.title,
    },
    {
      label: 'WIN STREAK',
      value: `${winStreak} 🔥`,
    },
  ];

  statBoxes.forEach((box, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 156 + col * 398;
    const by = 934 + row * 146;

    drawRoundedRect(ctx, bx, by, 382, 126, 20);
    ctx.fillStyle = '#FEF9C3';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#1C1917';
    ctx.stroke();

    ctx.fillStyle = '#57534E';
    ctx.font = "700 21px 'IBM Plex Mono', monospace";
    ctx.fillText(box.label, bx + 26, by + 44);

    ctx.fillStyle = '#1C1917';
    ctx.font = "700 36px 'Space Grotesk', sans-serif";
    ctx.fillText(box.value, bx + 26, by + 95);
  });

  // Footer Notebook Signature
  ctx.fillStyle = '#57534E';
  ctx.font = "600 22px 'IBM Plex Mono', monospace";
  ctx.fillText('LOCK! · 16 Parchi Thap · Can you beat my bench reflex?', 156, 1286);

  return new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

/**
 * 1-tap share or download of the Rough-Copy Score Card PNG.
 */
export async function shareOrDownloadScoreCard(
  payload: ScoreCardPayload
): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await renderRoughCopyScoreCardBlob(payload);
  if (!blob) return 'failed';

  const filename = 'lock-scorecard.png';
  const file = new File([blob], filename, { type: 'image/png' });
  const shareText = `I scored ${
    payload.view.seats[payload.view.viewerSeat]?.score ?? 0
  } pts on LOCK! (16 Parchi Thap) in ${payload.view.topic.title}!`;

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'LOCK! Match Result',
          text: shareText,
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall through to download
    }
  }

  // Fallback: trigger clean PNG download
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
