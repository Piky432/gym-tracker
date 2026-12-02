import type { UnitSystem } from '@/data/types';
import { formatWeightDelta } from '@/lib/units';

export const kcal = (n: number): string => Math.round(n).toLocaleString('en-US');
export const grams = (n: number): string => `${Math.round(n)} g`;
export const pct = (n: number): string => `${Math.round(n * 100)}%`;

export function deltaLabel(delta: number): string {
  const r = Math.round(delta);
  if (r === 0) return 'Maintenance — no deficit or surplus';
  return r < 0 ? `−${kcal(-r)} kcal/day deficit` : `+${kcal(r)} kcal/day surplus`;
}

export function weeklyChangeLabel(kg: number, units: UnitSystem): string {
  if (Math.abs(kg) < 0.005) return 'Weight should hold steady';
  return `≈ ${formatWeightDelta(kg, units, 2)}/week expected`;
}
