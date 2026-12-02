import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/Card';
import { useNutritionPlan } from '@/features/nutrition/useNutritionPlan';
import { MACRO_COLORS } from '@/features/nutrition/macroColors';

export function TargetsCard() {
  const { loading, plan } = useNutritionPlan();
  if (loading) return <Card className="h-28 animate-pulse" aria-busy="true" />;

  if (!plan) {
    return (
      <Card>
        <CardTitle>Daily targets</CardTitle>
        <p className="text-sm text-muted">
          <Link to="/nutrition" className="text-accent underline">
            Set up your profile
          </Link>{' '}
          to see your calorie and macro targets here.
        </p>
      </Card>
    );
  }

  const m = plan.macros;
  const macros = [
    { label: 'Protein', g: m.proteinG, color: MACRO_COLORS.protein },
    { label: 'Carbs', g: m.carbsG, color: MACRO_COLORS.carbs },
    { label: 'Fat', g: m.fatG, color: MACRO_COLORS.fat },
  ];

  return (
    <Link to="/nutrition" aria-label="Daily targets — open Nutrition">
      <Card>
        <CardTitle>Daily targets</CardTitle>
        <div className="flex items-end justify-between gap-3">
          <p>
            <span className="text-3xl font-bold tabular-nums">{Math.round(plan.calories.target).toLocaleString('en-US')}</span>
            <span className="ml-1 text-sm text-muted">kcal</span>
          </p>
          <dl className="flex gap-4 text-right">
            {macros.map((x) => (
              <div key={x.label}>
                <dt className="flex items-center justify-end gap-1 text-[11px] text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: x.color }} aria-hidden />
                  {x.label}
                </dt>
                <dd className="font-semibold tabular-nums">{Math.round(x.g)} g</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
    </Link>
  );
}
