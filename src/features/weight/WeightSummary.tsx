import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { Trend } from '@/components/ui/Trend';
import type { Goal, WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { todayISO, weekStartISO } from '@/lib/dates';
import { formatWeight, formatWeightDelta } from '@/lib/units';
import { trendTone, weeklyAverages, weeklyRateKg } from '@/lib/weightStats';

export function WeightSummary({
  entries,
  goal,
  footer,
}: {
  entries: WeightEntry[];
  goal?: Goal;
  footer?: ReactNode;
}) {
  const { units, weekStartsOn } = useSettings();
  const today = todayISO();
  const weeks = weeklyAverages(entries, weekStartsOn, today);
  const current = weeks.find((w) => w.weekStart === weekStartISO(today, weekStartsOn));
  const rate = weeklyRateKg(entries, today);

  return (
    <Card>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">This week</p>
          {current ? (
            <>
              <p className="text-2xl font-bold tabular-nums">{formatWeight(current.avgKg, units)}</p>
              <p className="text-xs text-muted">
                {current.daysLogged}/7 days · in progress
                {current.changeKg !== null && (
                  <>
                    {' · '}
                    <Trend
                      delta={current.changeKg}
                      tone={trendTone(current.changeKg, goal)}
                      label={formatWeightDelta(current.changeKg, units)}
                    />
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">No weigh-ins yet</p>
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">4-week trend</p>
          {rate !== null ? (
            <>
              <p className="text-2xl font-bold tabular-nums">
                <Trend delta={rate} tone={trendTone(rate, goal)} label={`${formatWeightDelta(rate, units)}`} />
              </p>
              <p className="text-xs text-muted">per week</p>
            </>
          ) : (
            <p className="text-sm text-muted">Needs ~1 week of data</p>
          )}
        </div>
      </div>
      {footer}
    </Card>
  );
}
