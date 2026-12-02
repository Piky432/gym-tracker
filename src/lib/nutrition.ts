/**
 * Calorie and macro calculations. Pure functions; inputs in metric (kg, cm).
 * All formulas are documented in the "How this was calculated" section of the Nutrition tab.
 */
import type { ActivityLevel, BulkRate, CutRate, Goal, Sex } from '@/data/types';
import { kgToLb, lbToKg } from './units';

export const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;
/** Rule of thumb: ~3,500 kcal ≈ 1 lb of body weight. */
export const KCAL_PER_LB_BODYWEIGHT = 3500;
export const CUT_DEFICIT: Record<CutRate, number> = { mild: 250, moderate: 500, aggressive: 750 };
export const BULK_SURPLUS: Record<BulkRate, number> = { lean: 250, standard: 500 };
export const CALORIE_MINIMUM: Record<Sex, number> = { female: 1200, male: 1500 };
export const PROTEIN_G_PER_LB_RANGE = { min: 0.7, max: 1.2 } as const;
export const FAT_PCT_RANGE = { min: 0.2, max: 0.35 } as const;
export const DEFAULT_FAT_PCT = 0.25;
export const FAT_FLOOR_G_PER_LB = 0.3;

export const ACTIVITY_LEVELS: readonly { value: ActivityLevel; label: string; description: string }[] = [
  { value: 1.2, label: 'Sedentary', description: 'Desk job, little exercise' },
  { value: 1.375, label: 'Lightly active', description: 'Exercise 1–3 days/week' },
  { value: 1.55, label: 'Moderately active', description: 'Exercise 3–5 days/week' },
  { value: 1.725, label: 'Very active', description: 'Exercise 6–7 days/week' },
  { value: 1.9, label: 'Extremely active', description: 'Physical job plus training' },
];

export interface BodyStats {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}

/** Mifflin-St Jeor BMR (kcal/day). */
export function bmrMifflinStJeor({ sex, weightKg, heightCm, age }: BodyStats): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
}

export const leanMassKg = (weightKg: number, bodyFatPct: number): number => weightKg * (1 - bodyFatPct / 100);

/** Katch-McArdle BMR (kcal/day) from lean body mass. */
export function bmrKatchMcArdle(weightKg: number, bodyFatPct: number): number {
  return 370 + 21.6 * leanMassKg(weightKg, bodyFatPct);
}

/** Total daily energy expenditure = BMR × activity multiplier. */
export const tdee = (bmr: number, activity: ActivityLevel): number => bmr * activity;

/** Requested daily calorie change for a goal (negative for a deficit). */
export function calorieAdjustment(goal: Goal, cutRate: CutRate, bulkRate: BulkRate): number {
  switch (goal) {
    case 'cut':
      return -CUT_DEFICIT[cutRate];
    case 'maintain':
      return 0;
    case 'bulk':
      return BULK_SURPLUS[bulkRate];
  }
}

export interface GoalCalories {
  target: number;
  /** Actual daily change vs TDEE after any clamping (negative = deficit). */
  delta: number;
  requestedDelta: number;
  /** True if the requested deficit would have gone below BMR, so the target was raised to BMR. */
  clampedToBmr: boolean;
  /** True if the target is below the sex-specific minimum (1,200 / 1,500 kcal). Warning only. */
  belowMinimum: boolean;
  minimum: number;
}

/**
 * Target calories for a goal. A deficit never takes the target below BMR (hard clamp).
 * Falling below 1,200 kcal (women) / 1,500 kcal (men) is allowed but flagged.
 */
export function goalCalories(args: {
  tdee: number;
  bmr: number;
  sex: Sex;
  goal: Goal;
  cutRate: CutRate;
  bulkRate: BulkRate;
}): GoalCalories {
  const requestedDelta = calorieAdjustment(args.goal, args.cutRate, args.bulkRate);
  let target = args.tdee + requestedDelta;
  let clampedToBmr = false;
  if (requestedDelta < 0 && target < args.bmr) {
    target = args.bmr;
    clampedToBmr = true;
  }
  const minimum = CALORIE_MINIMUM[args.sex];
  return {
    target,
    delta: target - args.tdee,
    requestedDelta,
    clampedToBmr,
    belowMinimum: target < minimum,
    minimum,
  };
}

/** Expected body-weight change per week (kg) from a daily calorie surplus/deficit. */
export function expectedWeeklyChangeKg(dailyDeltaKcal: number): number {
  return lbToKg((dailyDeltaKcal * 7) / KCAL_PER_LB_BODYWEIGHT);
}

export const defaultProteinGPerLb = (goal: Goal): number => (goal === 'cut' ? 1.0 : 0.8);

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export interface Macros {
  proteinG: number;
  fatG: number;
  carbsG: number;
  proteinGPerLb: number;
  fatPct: number;
  /** Fat was raised to the 0.3 g/lb floor. */
  fatFloorApplied: boolean;
  /** Protein + fat alone exceed the calorie target, so carbs are 0 and total kcal > target. */
  overBudget: boolean;
  /** Share of macro calories (sums to 1). */
  pct: { protein: number; fat: number; carbs: number };
}

/**
 * Protein: g/lb of body weight (default by goal, clamped 0.7–1.2).
 * Fat: % of calories (default 25%, clamped 20–35%), never below 0.3 g/lb.
 * Carbs: whatever calories remain.
 */
export function macros(args: {
  calories: number;
  weightKg: number;
  goal: Goal;
  proteinGPerLb?: number;
  fatPct?: number;
}): Macros {
  const lb = kgToLb(args.weightKg);
  const proteinGPerLb = clamp(
    args.proteinGPerLb ?? defaultProteinGPerLb(args.goal),
    PROTEIN_G_PER_LB_RANGE.min,
    PROTEIN_G_PER_LB_RANGE.max,
  );
  const fatPct = clamp(args.fatPct ?? DEFAULT_FAT_PCT, FAT_PCT_RANGE.min, FAT_PCT_RANGE.max);

  const proteinG = proteinGPerLb * lb;
  const fatFromPct = (fatPct * args.calories) / KCAL_PER_G.fat;
  const fatFloor = FAT_FLOOR_G_PER_LB * lb;
  const fatFloorApplied = fatFromPct < fatFloor;
  const fatG = Math.max(fatFromPct, fatFloor);

  const remaining = args.calories - proteinG * KCAL_PER_G.protein - fatG * KCAL_PER_G.fat;
  const overBudget = remaining < 0;
  const carbsG = Math.max(0, remaining) / KCAL_PER_G.carbs;

  const pk = proteinG * KCAL_PER_G.protein;
  const fk = fatG * KCAL_PER_G.fat;
  const ck = carbsG * KCAL_PER_G.carbs;
  const total = pk + fk + ck || 1;

  return {
    proteinG,
    fatG,
    carbsG,
    proteinGPerLb,
    fatPct,
    fatFloorApplied,
    overBudget,
    pct: { protein: pk / total, fat: fk / total, carbs: ck / total },
  };
}

export interface OtherTargets {
  fiberG: number;
  waterOz: { min: number; max: number };
  waterL: { min: number; max: number };
  sugarMaxG: number;
  sodiumMaxMg: number;
}

const OZ_TO_L = 0.0295735;

export function otherTargets(calories: number, weightKg: number): OtherTargets {
  const lb = kgToLb(weightKg);
  const waterOz = { min: 0.5 * lb, max: 0.7 * lb };
  return {
    fiberG: (14 * calories) / 1000,
    waterOz,
    waterL: { min: waterOz.min * OZ_TO_L, max: waterOz.max * OZ_TO_L },
    sugarMaxG: (0.1 * calories) / KCAL_PER_G.carbs,
    sodiumMaxMg: 2300,
  };
}

export type BmrFormula = 'mifflin' | 'katch';

export interface PlanInput extends BodyStats {
  activity: ActivityLevel;
  goal: Goal;
  cutRate: CutRate;
  bulkRate: BulkRate;
  bodyFatPct?: number;
  bmrFormula?: BmrFormula;
  proteinGPerLb?: number;
  fatPct?: number;
}

export interface NutritionPlan {
  bmrMifflin: number;
  bmrKatch: number | null;
  /** BMR actually used (Katch only if chosen and body fat is known). */
  bmr: number;
  formula: BmrFormula;
  tdee: number;
  calories: GoalCalories;
  weeklyChangeKg: number;
  macros: Macros;
  other: OtherTargets;
}

/**
 * Full plan for a profile. `goal` can be overridden to compare cut/maintain/bulk side by side;
 * macro overrides only apply to the profile's own goal so the comparison uses sensible defaults.
 */
export function computePlan(input: PlanInput, goalOverride?: Goal): NutritionPlan {
  const goal = goalOverride ?? input.goal;
  const bmrMifflin = bmrMifflinStJeor(input);
  const hasBf = input.bodyFatPct !== undefined && input.bodyFatPct > 0 && input.bodyFatPct < 100;
  const bmrKatch = hasBf ? bmrKatchMcArdle(input.weightKg, input.bodyFatPct as number) : null;
  const formula: BmrFormula = input.bmrFormula === 'katch' && bmrKatch !== null ? 'katch' : 'mifflin';
  const bmr = formula === 'katch' && bmrKatch !== null ? bmrKatch : bmrMifflin;
  const t = tdee(bmr, input.activity);
  const calories = goalCalories({ tdee: t, bmr, sex: input.sex, goal, cutRate: input.cutRate, bulkRate: input.bulkRate });
  const sameGoal = goal === input.goal;
  return {
    bmrMifflin,
    bmrKatch,
    bmr,
    formula,
    tdee: t,
    calories,
    weeklyChangeKg: expectedWeeklyChangeKg(calories.delta),
    macros: macros({
      calories: calories.target,
      weightKg: input.weightKg,
      goal,
      proteinGPerLb: sameGoal ? input.proteinGPerLb : undefined,
      fatPct: sameGoal ? input.fatPct : undefined,
    }),
    other: otherTargets(calories.target, input.weightKg),
  };
}
