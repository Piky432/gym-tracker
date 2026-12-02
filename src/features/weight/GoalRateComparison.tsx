import type { WeightEntry } from '@/data/types';
import { useNutritionPlan } from '@/features/nutrition/useNutritionPlan';
import { useSettings } from '@/hooks/settingsContext';
import { todayISO } from '@/lib/dates';
import { roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { weeklyRateKg } from '@/lib/weightStats';

/** "You're losing 0.8 lb/week; target is 1.0 lb/week". Compares the trend with the Nutrition goal. */
export function GoalRateComparison({ entries }: { entries: WeightEntry[] }) {
  const { units } = useSettings();
  const { plan, profile } = useNutritionPlan();
  const rate = weeklyRateKg(entries, todayISO());
  if (!plan || !profile || rate === null) return null;

  const u = weightUnit(units);
  const fmt = (kg: number) => roundTo(Math.abs(toDisplayWeight(kg, units)), 1).toFixed(1);
  const verb = rate < -0.02 ? 'losing' : rate > 0.02 ? 'gaining' : 'holding steady';
  const actual = verb === 'holding steady' ? "You're holding steady" : `You're ${verb} ${fmt(rate)} ${u}/week`;
  const target =
    profile.goal === 'maintain'
      ? 'target is to maintain'
      : `target is ${profile.goal === 'cut' ? 'losing' : 'gaining'} ${fmt(plan.weeklyChangeKg)} ${u}/week`;

  return (
    <p className="mt-3 border-t border-border pt-3 text-sm text-muted">
      {actual}; {target}.
    </p>
  );
}
