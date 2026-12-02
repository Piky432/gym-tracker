import { describe, expect, it } from 'vitest';
import type { Profile, WeightEntry } from '@/data/types';
import { resolveWeight } from './useNutritionPlan';

const profile: Profile = {
  id: 'me', sex: 'male', age: 30, heightCm: 180, weightKg: 90, useTrackerWeight: true,
  activity: 1.55, goal: 'cut', cutRate: 'moderate', bulkRate: 'lean',
};
const w = (date: string, weightKg: number): WeightEntry => ({ id: date, date, weightKg, createdAt: 0, updatedAt: 0 });

describe('resolveWeight', () => {
  it('uses the tracker 7-day average when enabled', () => {
    expect(resolveWeight(profile, [w('2026-12-01', 80), w('2026-12-02', 82)])).toEqual({
      weightKg: 81, source: 'tracker', trackerDate: '2026-12-02',
    });
  });
  it('falls back to the manual weight with no entries or when disabled', () => {
    expect(resolveWeight(profile, [])).toEqual({ weightKg: 90, source: 'manual' });
    expect(resolveWeight({ ...profile, useTrackerWeight: false }, [w('2026-12-01', 80)]).source).toBe('manual');
  });
});
