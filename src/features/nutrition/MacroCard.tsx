import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import type { Profile } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { FAT_PCT_RANGE, PROTEIN_G_PER_LB_RANGE, type NutritionPlan } from '@/lib/nutrition';
import { kgToLb } from '@/lib/units';
import { grams, kcal, pct } from './format';
import { patchProfile } from './profileActions';

export const MACRO_COLORS = { protein: '#38bdf8', carbs: '#a3e635', fat: '#fbbf24' } as const;
/** g per lb → g per kg (there are ~2.2046 lb in a kg). */
const G_PER_KG_PER_G_PER_LB = kgToLb(1);

export function MacroCard({ plan, profile }: { plan: NutritionPlan; profile: Profile }) {
  const { units } = useSettings();
  const m = plan.macros;
  const rows = [
    { key: 'protein', label: 'Protein', g: m.proteinG, share: m.pct.protein, color: MACRO_COLORS.protein },
    { key: 'carbs', label: 'Carbs', g: m.carbsG, share: m.pct.carbs, color: MACRO_COLORS.carbs },
    { key: 'fat', label: 'Fat', g: m.fatG, share: m.pct.fat, color: MACRO_COLORS.fat },
  ] as const;

  const proteinLabel =
    units === 'imperial'
      ? `${m.proteinGPerLb.toFixed(2)} g/lb`
      : `${(m.proteinGPerLb * G_PER_KG_PER_G_PER_LB).toFixed(1)} g/kg`;
  const customised = profile.proteinGPerLb !== undefined || profile.fatPct !== undefined;

  return (
    <Card>
      <CardTitle
        action={
          customised ? (
            <Button size="sm" variant="ghost" onClick={() => void patchProfile({ proteinGPerLb: undefined, fatPct: undefined })}>
              Reset
            </Button>
          ) : undefined
        }
      >
        Macros
      </CardTitle>
      <div className="flex items-center gap-4">
        <div className="relative h-32 w-32 shrink-0" role="img" aria-label={rows.map((r) => `${r.label} ${pct(r.share)}`).join(', ')}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows.map((r) => ({ name: r.label, value: Math.max(r.share, 0.0001) }))} dataKey="value" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                {rows.map((r) => (
                  <Cell key={r.key} fill={r.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold tabular-nums">{kcal(plan.calories.target)}</span>
            <span className="text-[10px] text-muted">kcal</span>
          </div>
        </div>
        <ul className="flex flex-1 flex-col gap-2">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                {r.label}
              </span>
              <span className="whitespace-nowrap text-right tabular-nums">
                <span className="font-semibold">{grams(r.g)}</span>
                <span className="ml-2 text-xs text-muted">{pct(r.share)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <Slider
          label="Protein"
          valueLabel={proteinLabel}
          min={PROTEIN_G_PER_LB_RANGE.min}
          max={PROTEIN_G_PER_LB_RANGE.max}
          step={0.05}
          value={m.proteinGPerLb}
          onChange={(v) => void patchProfile({ proteinGPerLb: v })}
        />
        <Slider
          label="Fat"
          valueLabel={`${pct(m.fatPct)} of calories${m.fatFloorApplied ? ' (raised to 0.3 g/lb minimum)' : ''}`}
          min={FAT_PCT_RANGE.min}
          max={FAT_PCT_RANGE.max}
          step={0.01}
          value={m.fatPct}
          onChange={(v) => void patchProfile({ fatPct: v })}
        />
      </div>
    </Card>
  );
}

function Slider(props: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex justify-between text-sm">
        <span className="font-medium text-muted">{props.label}</span>
        <span className="tabular-nums">{props.valueLabel}</span>
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="h-8 w-full accent-[var(--color-accent)]"
      />
    </label>
  );
}
