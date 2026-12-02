/** Formats seconds as m:ss (e.g. 90 → "1:30"). Negative values clamp to 0. */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
