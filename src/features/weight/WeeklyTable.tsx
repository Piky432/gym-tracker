import { format } from 'date-fns';
import { Card, CardTitle } from '@/components/ui/Card';
import { Trend } from '@/components/ui/Trend';
import type { Goal, WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate, todayISO } from '@/lib/dates';
import { formatWeight, formatWeightDelta, roundTo, toDisplayWeight } from '@/lib/units';
import { trendTone, weeklyAverages } from '@/lib/weightStats';

export function WeeklyTable({ entries, goal }: { entries: WeightEntry[]; goal?: Goal }) {
  const { units, weekStartsOn } = useSettings();
  const weeks = weeklyAverages(entries, weekStartsOn, todayISO()).reverse();
  if (weeks.length === 0) return null;
  const d = (kg: number) => roundTo(toDisplayWeight(kg, units), 1).toFixed(1);

  return (
    <Card>
      <CardTitle>Weekly averages</CardTitle>
      <ul className="divide-y divide-border">
        {weeks.map((w) => (
          <li key={w.weekStart} className="flex items-center justify-between gap-3 py-2.5">
            <div>
              <p className="font-medium">
                {format(fromISODate(w.weekStart), 'MMM d')} – {format(fromISODate(w.weekEnd), 'MMM d')}
                {w.inProgress && (
                  <span className="ml-2 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
                    In progress
                  </span>
                )}
              </p>
              <p className="text-xs text-muted tabular-nums">
                {w.daysLogged}/7 days · range {d(w.minKg)}–{d(w.maxKg)}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold tabular-nums">{formatWeight(w.avgKg, units)}</p>
              <p className="text-xs">
                {w.changeKg === null ? (
                  <span className="text-muted">—</span>
                ) : (
                  <Trend delta={w.changeKg} tone={trendTone(w.changeKg, goal)} label={formatWeightDelta(w.changeKg, units)} />
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
