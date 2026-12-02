import { PageHeader } from '@/components/ui/PageHeader';
import { LoadingState } from '@/components/ui/States';
import { useSettings } from '@/hooks/settingsContext';
import { CompareGoalsCard } from './CompareGoalsCard';
import { HowCalculated } from './HowCalculated';
import { MacroCard } from './MacroCard';
import { OtherTargetsCard } from './OtherTargetsCard';
import { ProfileForm } from './ProfileForm';
import { ResultsCard } from './ResultsCard';
import { toPlanInput, useNutritionPlan } from './useNutritionPlan';

export function NutritionPage() {
  const { units } = useSettings();
  const { loading, profile, plan, weight, entries } = useNutritionPlan();
  if (loading) return <LoadingState />;

  return (
    <>
      <PageHeader title="Nutrition" subtitle="Calories & macros" />
      <div className="flex flex-col gap-4">
        {profile && plan && weight && (
          <>
            <ResultsCard plan={plan} />
            <MacroCard plan={plan} profile={profile} />
            <CompareGoalsCard input={toPlanInput(profile, weight.weightKg)} />
            <OtherTargetsCard other={plan.other} />
          </>
        )}
        {/* Remount on unit change so the height inputs re-derive ft/in vs cm. */}
        <ProfileForm key={units} profile={profile} entries={entries} />
        <HowCalculated />
        <p className="px-2 text-center text-xs text-muted">
          These are estimates based on population averages, not medical advice. Adjust based on how your weight actually
          changes over 2–3 weeks.
        </p>
      </div>
    </>
  );
}
