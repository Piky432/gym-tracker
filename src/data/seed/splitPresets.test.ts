import { describe, expect, it } from 'vitest';
import { createSplitFromPreset, SPLIT_PRESETS } from './splitPresets';

describe('split presets', () => {
  it('builds every preset with valid seed exercise references', () => {
    for (const p of SPLIT_PRESETS) {
      const s = createSplitFromPreset(p.value, 0);
      expect(s.days.length).toBeGreaterThan(0);
      for (const d of s.days) for (const e of d.exercises) expect(e.exerciseId.startsWith('seed-')).toBe(true);
    }
  });
  it('PPL has 6 training days and a rest day', () => {
    const s = createSplitFromPreset('ppl', 0);
    expect(s.days.filter((d) => !d.isRest)).toHaveLength(6);
    expect(s.days.filter((d) => d.isRest)).toHaveLength(1);
  });
});
