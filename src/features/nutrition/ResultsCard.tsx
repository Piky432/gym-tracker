import { Card, CardTitle } from '@/components/ui/Card';
import { useSettings } from '@/hooks/settingsContext';
import type { NutritionPlan } from '@/lib/nutrition';
import { deltaLabel, kcal, weeklyChangeLabel } from './format';
import { cn } from '@/utils/cn';

export function ResultsCard({ plan }: { plan: NutritionPlan }) {
  const { units } = useSettings();
  const c = plan.calories;
  return (
    <Card>
      <CardTitle>Daily calories</CardTitle>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="BMR" value={kcal(plan.bmr)} sub={plan.formula === 'katch' ? 'Katch-McArdle' : 'Mifflin-St Jeor'} />
        <Stat label="Maintenance" value={kcal(plan.tdee)} sub="TDEE" />
        <Stat label="Target" value={kcal(c.target)} sub="kcal/day" highlight />
      </div>
      <p className={cn('mt-3 text-center font-semibold', c.delta < 0 ? 'text-sky-400' : c.delta > 0 ? 'text-accent' : 'text-muted')}>
        {deltaLabel(c.delta)}
      </p>
      <p className="text-center text-sm text-muted">{weeklyChangeLabel(plan.weeklyChangeKg, units)}</p>
      {plan.bmrKatch !== null && (
        <p className="mt-2 text-center text-xs text-muted">
          BMR by formula: Mifflin-St Jeor {kcal(plan.bmrMifflin)} · Katch-McArdle {kcal(plan.bmrKatch)}
        </p>
      )}
      <div className="mt-3 flex flex-col gap-2">
        {c.clampedToBmr && (
          <Warning>
            A {kcal(-c.requestedDelta)} kcal deficit would put you below your BMR, so your target is set to your BMR
            ({kcal(plan.bmr)} kcal) instead. Choose a milder rate or add activity.
          </Warning>
        )}
        {c.belowMinimum && (
          <Warning>
            This target is below {kcal(c.minimum)} kcal/day, the usual minimum without medical supervision.
          </Warning>
        )}
        {plan.macros.overBudget && (
          <Warning>Protein and fat alone exceed your calorie target, so there's no room for carbs. Lower protein or fat.</Warning>
        )}
      </div>
    </Card>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={cn('rounded-xl p-2', highlight ? 'bg-accent/15' : 'bg-surface-2')}>
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className={cn('text-xl font-bold tabular-nums', highlight && 'text-accent')}>{value}</p>
      <p className="text-[11px] text-muted">{sub}</p>
    </div>
  );
}

export function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-warn">
      ⚠️ {children}
    </p>
  );
}
