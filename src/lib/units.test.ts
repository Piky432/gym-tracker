import { describe, expect, it } from 'vitest';
import {
  cmToFtIn,
  formatHeight,
  formatWeight,
  formatWeightDelta,
  fromDisplayWeight,
  ftInToCm,
  kgToLb,
  lbToKg,
  parseNumber,
  roundTo,
  toDisplayWeight,
} from './units';

describe('weight conversion', () => {
  it('converts known values', () => {
    expect(lbToKg(1)).toBeCloseTo(0.45359237, 10);
    expect(kgToLb(100)).toBeCloseTo(220.462, 3);
  });

  it('round-trips lb → kg → lb without drift', () => {
    for (const lb of [0, 0.5, 100, 185, 185.4, 315, 999.9]) {
      expect(kgToLb(lbToKg(lb))).toBeCloseTo(lb, 9);
    }
  });

  it('round-trips through the display helpers in both unit systems', () => {
    for (const v of [50, 82.3, 140]) {
      expect(toDisplayWeight(fromDisplayWeight(v, 'imperial'), 'imperial')).toBeCloseTo(v, 9);
      expect(toDisplayWeight(fromDisplayWeight(v, 'metric'), 'metric')).toBe(v);
    }
  });

  it('switching display units repeatedly never changes the stored value', () => {
    const storedKg = lbToKg(185);
    let shown = toDisplayWeight(storedKg, 'imperial');
    for (let i = 0; i < 50; i++) {
      shown = toDisplayWeight(fromDisplayWeight(shown, 'imperial'), 'imperial');
    }
    expect(fromDisplayWeight(shown, 'imperial')).toBeCloseTo(storedKg, 9);
  });

  it('formats weights and deltas', () => {
    expect(formatWeight(lbToKg(185), 'imperial')).toBe('185.0 lb');
    expect(formatWeight(80, 'metric')).toBe('80.0 kg');
    expect(formatWeightDelta(lbToKg(-1.24), 'imperial')).toBe('−1.2 lb');
    expect(formatWeightDelta(0.4, 'metric')).toBe('+0.4 kg');
    expect(formatWeightDelta(0.01, 'metric')).toBe('±0.0 kg');
  });
});

describe('height conversion', () => {
  it('converts ft/in to cm', () => {
    expect(ftInToCm(5, 10)).toBeCloseTo(177.8, 6);
    expect(ftInToCm(6, 0)).toBeCloseTo(182.88, 6);
  });

  it('round-trips ft/in → cm → ft/in', () => {
    for (let ft = 4; ft <= 7; ft++) {
      for (let inch = 0; inch < 12; inch++) {
        expect(cmToFtIn(ftInToCm(ft, inch))).toEqual({ ft, in: inch });
      }
    }
  });

  it('carries 12 inches into the next foot when rounding', () => {
    // 182.8 cm = 71.97 in → rounds to 72 in → 6′0″, not 5′12″
    expect(cmToFtIn(182.8)).toEqual({ ft: 6, in: 0 });
  });

  it('formats height', () => {
    expect(formatHeight(177.8, 'imperial')).toBe('5′10″');
    expect(formatHeight(177.8, 'metric')).toBe('178 cm');
  });
});

describe('helpers', () => {
  it('rounds half up correctly', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(2.45, 1)).toBe(2.5);
  });

  it('parses numeric input', () => {
    expect(parseNumber('185.5')).toBe(185.5);
    expect(parseNumber(' 82,4 ')).toBe(82.4);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
});
