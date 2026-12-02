import { describe, expect, it } from 'vitest';
import { epley1RM } from './oneRepMax';

describe('epley1RM', () => {
  it('applies weight × (1 + reps/30)', () => {
    expect(epley1RM(100, 10)).toBeCloseTo(133.333, 3);
    expect(epley1RM(100, 5)).toBeCloseTo(116.667, 3);
    expect(epley1RM(60, 30)).toBe(120);
  });
  it('treats a single rep as the 1RM', () => {
    expect(epley1RM(140, 1)).toBe(140);
  });
  it('returns 0 for no reps or no load', () => {
    expect(epley1RM(100, 0)).toBe(0);
    expect(epley1RM(0, 12)).toBe(0);
  });
});
