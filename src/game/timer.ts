/** Format elapsed round duration as MM:SS using zero-padded tabular numerals */
export function formatRoundStopwatchMMSS(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Pure pause-safe stopwatch accumulator step (clamped to prevent huge jumps on tab switch) */
export function stepRoundStopwatchMs(
  currentElapsedMs: number,
  deltaMs: number,
  isRunning: boolean
): number {
  if (!isRunning || deltaMs <= 0) return Math.max(0, currentElapsedMs);
  const clampedDelta = Math.min(deltaMs, 1500);
  return Math.max(0, currentElapsedMs + clampedDelta);
}
