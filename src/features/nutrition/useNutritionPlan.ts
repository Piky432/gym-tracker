import { useMemo } from 'react';
import type { Profile, WeightEntry } from '@/data/types';
import { useProfile, useWeights } from '@/hooks/data';
import { computePlan, type NutritionPlan, type PlanInput } from '@/lib/nutrition';
import { latestSevenDayAverage } from '@/lib/weightStats';

export interface WeightSource {
  weightKg: number;
  source: 'tracker' | 'manual';
  /** Date of the last weigh-in the tracker average ends on. */
  trackerDate?: string;
}

/** Resolves which body weight the calculator uses: the tracker's 7-day average when enabled and available. */
export function resolveWeight(profile: Profile, entries: readonly WeightEntry[] | undefined): WeightSource {
  const avg = entries ? latestSevenDayAverage(entries) : null;
  if (profile.useTrackerWeight && avg) return { weightKg: avg.avgKg, source: 'tracker', trackerDate: avg.date };
  return { weightKg: profile.weightKg, source: 'manual' };
}

export function toPlanInput(profile: Profile, weightKg: number): PlanInput {
  return {
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg,
    activity: profile.activity,
    goal: profile.goal,
    cutRate: profile.cutRate,
    bulkRate: profile.bulkRate,
    bodyFatPct: profile.bodyFatPct,
    bmrFormula: profile.bmrFormula,
    proteinGPerLb: profile.proteinGPerLb,
    fatPct: profile.fatPct,
  };
}

/** Live nutrition plan; recalculates automatically when the profile or weigh-ins change. */
export function useNutritionPlan(): {
  loading: boolean;
  profile: Profile | null;
  plan: NutritionPlan | null;
  weight: WeightSource | null;
  entries: WeightEntry[] | undefined;
} {
  const { data: profile, loading } = useProfile();
  const { data: entries } = useWeights();
  return useMemo(() => {
    if (!profile) return { loading, profile: profile ?? null, plan: null, weight: null, entries };
    const weight = resolveWeight(profile, entries);
    return { loading, profile, plan: computePlan(toPlanInput(profile, weight.weightKg)), weight, entries };
  }, [profile, entries, loading]);
}
