import { Card } from '@/components/ui/Card';

export function HowCalculated() {
  return (
    <Card>
      <details>
        <summary className="cursor-pointer text-sm font-semibold uppercase tracking-wide text-muted">
          How this was calculated
        </summary>
        <div className="mt-3 flex flex-col gap-3 text-sm text-muted">
          <p>
            <strong className="text-text">BMR</strong> (calories you burn at complete rest) uses the{' '}
            <em>Mifflin-St Jeor</em> equation: 10 × weight (kg) + 6.25 × height (cm) − 5 × age, then +5 for men or −161
            for women. If you enter body fat %, you can switch to <em>Katch-McArdle</em>: 370 + 21.6 × lean mass (kg),
            which ignores fat mass and can be more accurate for lean or very muscular people.
          </p>
          <p>
            <strong className="text-text">Maintenance (TDEE)</strong> is BMR multiplied by your activity level (1.2 to
            1.9).
          </p>
          <p>
            <strong className="text-text">Target</strong> subtracts 250/500/750 kcal for a mild/moderate/aggressive cut or
            adds 250/500 kcal for a lean/standard bulk. A cut never drops below your BMR, and you'll get a warning under
            1,200 kcal (women) or 1,500 kcal (men). Roughly 3,500 kcal equals 1 lb of body weight, so a 500 kcal daily
            deficit is about 1 lb per week.
          </p>
          <p>
            <strong className="text-text">Macros:</strong> protein is 1.0 g per lb of body weight on a cut and 0.8 g/lb
            otherwise (adjustable 0.7–1.2). Fat is 25% of calories (adjustable 20–35%) but never below 0.3 g/lb. Carbs fill
            the remaining calories. Protein and carbs have 4 kcal per gram; fat has 9.
          </p>
          <p>
            <strong className="text-text">Body weight</strong> comes from your weight tracker's latest 7-day average when
            that option is on, so targets update automatically as your weight changes.
          </p>
        </div>
      </details>
    </Card>
  );
}
