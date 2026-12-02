import { Card, CardTitle } from '@/components/ui/Card';
import { useSettings } from '@/hooks/settingsContext';
import type { OtherTargets } from '@/lib/nutrition';

export function OtherTargetsCard({ other }: { other: OtherTargets }) {
  const { units } = useSettings();
  const water =
    units === 'imperial'
      ? `${Math.round(other.waterOz.min)}–${Math.round(other.waterOz.max)} oz`
      : `${other.waterL.min.toFixed(1)}–${other.waterL.max.toFixed(1)} L`;
  const items = [
    { label: 'Fiber', value: `${Math.round(other.fiberG)} g`, note: '14 g per 1,000 kcal' },
    { label: 'Water', value: water, note: '0.5–0.7 oz per lb body weight' },
    { label: 'Sugar', value: `< ${Math.round(other.sugarMaxG)} g`, note: 'Under 10% of calories' },
    { label: 'Sodium', value: '< 2,300 mg', note: 'General guideline' },
  ];
  return (
    <Card>
      <CardTitle>Other daily targets</CardTitle>
      <dl className="grid grid-cols-2 gap-3">
        {items.map((i) => (
          <div key={i.label} className="rounded-xl bg-surface-2 p-3">
            <dt className="text-xs text-muted">{i.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{i.value}</dd>
            <dd className="text-[11px] text-muted">{i.note}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
