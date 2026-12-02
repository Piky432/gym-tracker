/**
 * Unit conversion. Data is always stored in kg / cm; these helpers convert
 * at the display / input boundary only.
 */
import type { UnitSystem } from '@/data/types';

export const KG_PER_LB = 0.45359237; // exact, by definition
export const CM_PER_IN = 2.54; // exact, by definition
export const IN_PER_FT = 12;

export const lbToKg = (lb: number): number => lb * KG_PER_LB;
export const kgToLb = (kg: number): number => kg / KG_PER_LB;
export const inToCm = (inches: number): number => inches * CM_PER_IN;
export const cmToIn = (cm: number): number => cm / CM_PER_IN;

export function roundTo(n: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

export function ftInToCm(feet: number, inches: number): number {
  return inToCm(feet * IN_PER_FT + inches);
}

/** Splits cm into whole feet + inches rounded to `inchDecimals`, carrying 12" into the next foot. */
export function cmToFtIn(cm: number, inchDecimals = 0): { ft: number; in: number } {
  const totalIn = roundTo(cmToIn(cm), inchDecimals);
  const ft = Math.floor(totalIn / IN_PER_FT);
  return { ft, in: roundTo(totalIn - ft * IN_PER_FT, inchDecimals) };
}

export const weightUnit = (units: UnitSystem): 'lb' | 'kg' => (units === 'imperial' ? 'lb' : 'kg');

/** kg → number in the user's unit (unrounded). */
export const toDisplayWeight = (kg: number, units: UnitSystem): number =>
  units === 'imperial' ? kgToLb(kg) : kg;

/** Number in the user's unit → kg. */
export const fromDisplayWeight = (value: number, units: UnitSystem): number =>
  units === 'imperial' ? lbToKg(value) : value;

export function formatWeight(kg: number, units: UnitSystem, decimals = 1): string {
  return `${roundTo(toDisplayWeight(kg, units), decimals).toFixed(decimals)} ${weightUnit(units)}`;
}

/** Weight-change formatting with explicit sign, e.g. "+0.4 lb" / "−1.2 kg". */
export function formatWeightDelta(kgDelta: number, units: UnitSystem, decimals = 1): string {
  const v = roundTo(toDisplayWeight(kgDelta, units), decimals);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '±';
  return `${sign}${Math.abs(v).toFixed(decimals)} ${weightUnit(units)}`;
}

export function formatHeight(cm: number, units: UnitSystem): string {
  if (units === 'metric') return `${Math.round(cm)} cm`;
  const { ft, in: inches } = cmToFtIn(cm);
  return `${ft}′${inches}″`;
}

/** Parses user-typed numeric input; accepts "," as decimal separator. Returns null if not a finite number. */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim().replace(',', '.');
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}
