import type { UnitSystem, Workout } from '@/data/types';
import { roundTo, toDisplayWeight, weightUnit } from '@/lib/units';

export function workoutDurationMin(w: Workout): number | null {
  return w.endedAt ? Math.max(0, Math.round((w.endedAt - w.startedAt) / 60000)) : null;
}

export function formatDurationMin(min: number | null): string {
  if (min === null) return '—';
  const h = Math.floor(min / 60);
  return h ? `${h}h ${min % 60}m` : `${min}m`;
}

/** Compact volume: "12,450 lb" or "12.5k lb" for big numbers. */
export function formatVolume(kg: number, units: UnitSystem): string {
  const v = toDisplayWeight(kg, units);
  const s = v >= 100_000 ? `${roundTo(v / 1000, 1)}k` : Math.round(v).toLocaleString('en-US');
  return `${s} ${weightUnit(units)}`;
}
