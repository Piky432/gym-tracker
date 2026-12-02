import { describe, expect, it } from 'vitest';
import {
  bmrKatchMcArdle,
  bmrMifflinStJeor,
  computePlan,
  expectedWeeklyChangeKg,
  goalCalories,
  leanMassKg,
  macros,
  otherTargets,
  tdee,
  type PlanInput,
} from './nutrition';
import { kgToLb, lbToKg } from './units';

const male = { sex: 'male', weightKg: 80, heightCm: 180, age: 30 } as const;

describe('BMR', () => {
  it('Mifflin-St Jeor for men and women', () => {
    expect(bmrMifflinStJeor(male)).toBe(1780);
    expect(bmrMifflinStJeor({ ...male, sex: 'female' })).toBe(1614);
  });

  it('Katch-McArdle from lean mass', () => {
    expect(leanMassKg(80, 20)).toBe(64);
    expect(bmrKatchMcArdle(80, 20)).toBeCloseTo(1752.4, 6);
  });

  it('TDEE multiplies by activity', () => {
    expect(tdee(1780, 1.55)).toBeCloseTo(2759, 6);
    expect(tdee(1000, 1.9)).toBeCloseTo(1900, 6);
  });
});

describe('goalCalories', () => {
  const base = { bmr: 1780, sex: 'male', cutRate: 'moderate', bulkRate: 'lean' } as const;

  it('applies cut / maintain / bulk adjustments', () => {
    expect(goalCalories({ ...base, tdee: 2759, goal: 'cut' })).toMatchObject({ target: 2259, delta: -500, clampedToBmr: false });
    expect(goalCalories({ ...base, tdee: 2759, goal: 'maintain' })).toMatchObject({ target: 2759, delta: 0 });
    expect(goalCalories({ ...base, tdee: 2759, goal: 'bulk' }).target).toBe(3009);
    expect(goalCalories({ ...base, tdee: 2759, goal: 'bulk', bulkRate: 'standard' }).target).toBe(3259);
    expect(goalCalories({ ...base, tdee: 2759, goal: 'cut', cutRate: 'mild' }).target).toBe(2509);
    expect(goalCalories({ ...base, tdee: 2759, goal: 'cut', cutRate: 'aggressive' }).target).toBe(2009);
  });

  it('never cuts below BMR', () => {
    const r = goalCalories({ ...base, tdee: 2136, goal: 'cut', cutRate: 'aggressive' });
    expect(r.target).toBe(1780);
    expect(r.clampedToBmr).toBe(true);
    expect(r.delta).toBe(1780 - 2136);
    expect(r.requestedDelta).toBe(-750);
    expect(r.belowMinimum).toBe(false);
  });

  it('warns (but allows) targets under the sex-specific minimum', () => {
    // Small woman: BMR 976.5, TDEE 1342.69, mild cut → 1092.69 (above BMR, below 1,200).
    const bmr = bmrMifflinStJeor({ sex: 'female', weightKg: 45, heightCm: 150, age: 50 });
    expect(bmr).toBe(976.5);
    const r = goalCalories({ bmr, tdee: tdee(bmr, 1.375), sex: 'female', goal: 'cut', cutRate: 'mild', bulkRate: 'lean' });
    expect(r.clampedToBmr).toBe(false);
    expect(r.belowMinimum).toBe(true);
    expect(r.minimum).toBe(1200);
  });

  it('flags the male minimum of 1,500', () => {
    const r = goalCalories({ bmr: 1300, tdee: 1600, sex: 'male', goal: 'cut', cutRate: 'mild', bulkRate: 'lean' });
    expect(r.target).toBe(1350);
    expect(r.belowMinimum).toBe(true);
  });

  it('BMR clamp and minimum warning can both apply', () => {
    const r = goalCalories({ bmr: 1100, tdee: 1320, sex: 'female', goal: 'cut', cutRate: 'moderate', bulkRate: 'lean' });
    expect(r).toMatchObject({ target: 1100, clampedToBmr: true, belowMinimum: true });
  });
});

describe('expectedWeeklyChangeKg', () => {
  it('uses 3,500 kcal per lb', () => {
    expect(kgToLb(expectedWeeklyChangeKg(-500))).toBeCloseTo(-1, 10);
    expect(kgToLb(expectedWeeklyChangeKg(250))).toBeCloseTo(0.5, 10);
    expect(expectedWeeklyChangeKg(0)).toBe(0);
  });
});

describe('macros', () => {
  it('computes protein, fat and carbs from defaults on a cut', () => {
    const m = macros({ calories: 2259, weightKg: 80, goal: 'cut' });
    const lb = kgToLb(80);
    expect(m.proteinG).toBeCloseTo(lb * 1.0, 6);
    expect(m.fatG).toBeCloseTo((0.25 * 2259) / 9, 6);
    expect(m.carbsG).toBeCloseTo((2259 - lb * 4 - 0.25 * 2259) / 4, 6);
    expect(m.fatFloorApplied).toBe(false);
    expect(m.overBudget).toBe(false);
    expect(m.pct.protein + m.pct.fat + m.pct.carbs).toBeCloseTo(1, 10);
  });

  it('uses 0.8 g/lb protein on maintain and bulk', () => {
    expect(macros({ calories: 2700, weightKg: lbToKg(200), goal: 'maintain' }).proteinG).toBeCloseTo(160, 6);
    expect(macros({ calories: 3000, weightKg: lbToKg(200), goal: 'bulk' }).proteinG).toBeCloseTo(160, 6);
  });

  it('clamps protein and fat overrides to their allowed ranges', () => {
    const m = macros({ calories: 2500, weightKg: lbToKg(200), goal: 'cut', proteinGPerLb: 2, fatPct: 0.5 });
    expect(m.proteinGPerLb).toBe(1.2);
    expect(m.fatPct).toBe(0.35);
    const low = macros({ calories: 2500, weightKg: lbToKg(200), goal: 'cut', proteinGPerLb: 0.1, fatPct: 0.05 });
    expect(low.proteinGPerLb).toBe(0.7);
    expect(low.fatPct).toBe(0.2);
  });

  it('never lets fat drop below 0.3 g/lb', () => {
    const m = macros({ calories: 1500, weightKg: lbToKg(220), goal: 'cut', fatPct: 0.2 });
    expect(m.fatFloorApplied).toBe(true);
    expect(m.fatG).toBeCloseTo(66, 6);
  });

  it('sets carbs to 0 and flags when protein + fat exceed the target', () => {
    const m = macros({ calories: 1200, weightKg: lbToKg(265), goal: 'cut', proteinGPerLb: 1.2 });
    expect(m.carbsG).toBe(0);
    expect(m.overBudget).toBe(true);
  });
});

describe('otherTargets', () => {
  it('computes fiber, water, sugar and sodium', () => {
    const o = otherTargets(2000, lbToKg(180));
    expect(o.fiberG).toBe(28);
    expect(o.sugarMaxG).toBe(50);
    expect(o.sodiumMaxMg).toBe(2300);
    expect(o.waterOz.min).toBeCloseTo(90, 6);
    expect(o.waterOz.max).toBeCloseTo(126, 6);
    expect(o.waterL.min).toBeCloseTo(2.66, 2);
  });
});

describe('computePlan', () => {
  const input: PlanInput = {
    ...male,
    activity: 1.55,
    goal: 'cut',
    cutRate: 'moderate',
    bulkRate: 'lean',
  };

  it('chains BMR → TDEE → target → macros', () => {
    const p = computePlan(input);
    expect(p.formula).toBe('mifflin');
    expect(p.bmr).toBe(1780);
    expect(p.tdee).toBeCloseTo(2759, 6);
    expect(p.calories.target).toBeCloseTo(2259, 6);
    expect(kgToLb(p.weeklyChangeKg)).toBeCloseTo(-1, 10);
    expect(p.bmrKatch).toBeNull();
  });

  it('uses Katch-McArdle only when chosen and body fat is known', () => {
    expect(computePlan({ ...input, bmrFormula: 'katch' }).formula).toBe('mifflin');
    const p = computePlan({ ...input, bmrFormula: 'katch', bodyFatPct: 20 });
    expect(p.formula).toBe('katch');
    expect(p.bmr).toBeCloseTo(1752.4, 6);
    expect(computePlan({ ...input, bodyFatPct: 20 }).bmrKatch).toBeCloseTo(1752.4, 6);
  });

  it('goal override ignores the profile macro overrides', () => {
    const withOverrides = { ...input, proteinGPerLb: 1.2 };
    expect(computePlan(withOverrides).macros.proteinGPerLb).toBe(1.2);
    expect(computePlan(withOverrides, 'bulk').macros.proteinGPerLb).toBe(0.8);
  });
});
