import { Card, CardTitle } from '@/components/ui/Card';
import type { Goal } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { computePlan, type PlanInput } from '@/lib/nutrition';
import { cn } from '@/utils/cn';
import { grams, kcal, weeklyChangeLabel } from './format';
import { patchProfile } from './profileActions';

const GOALS: { goal: Goal; label: string }[] = [
  { goal: 'cut', label: 'Cut' },
  { goal: 'maintain', label: 'Maintain' },
  { goal: 'bulk', label: 'Bulk' },
];

export function CompareGoalsCard({ input }: { input: PlanInput }) {
  const { units } = useSettings();
  return (
    <Card>
      <CardTitle>Compare goals</CardTitle>
      <div className="grid grid-cols-3 gap-2">
        {GOALS.map(({ goal, label }) => {
          const p = computePlan(input, goal);
          const active = goal === input.goal;
          const rate = goal === 'cut' ? input.cutRate : goal === 'bulk' ? input.bulkRate : null;
          return (
            <button
              key={goal}
              type="button"
              aria-pressed={active}
              onClick={() => void patchProfile({ goal })}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-xl border p-2.5 text-center',
                active ? 'border-accent bg-accent/10' : 'border-border bg-surface-2',
              )}
            >
              <span className={cn('text-sm font-semibold', active && 'text-accent')}>{label}</span>
              {rate && <span className="text-[10px] capitalize text-muted">{rate}</span>}
              <span className="mt-1 text-lg font-bold tabular-nums">{kcal(p.calories.target)}</span>
              <span className="text-[10px] text-muted">kcal/day</span>
              <span className="mt-1 text-xs tabular-nums text-muted">
                P {grams(p.macros.proteinG)}
                <br />C {grams(p.macros.carbsG)}
                <br />F {grams(p.macros.fatG)}
              </span>
              <span className="mt-1 text-[10px] leading-tight text-muted">{weeklyChangeLabel(p.weeklyChangeKg, units).replace(' expected', '')}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Tap a goal to switch to it. Comparison uses default macro splits for each goal.</p>
    </Card>
  );
}
