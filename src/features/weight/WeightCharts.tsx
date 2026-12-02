import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardTitle } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { chart } from '@/components/ui/chartTheme';
import type { WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate, todayISO } from '@/lib/dates';
import { roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { filterByRange, movingAverage, weeklyAverages, type TimeRange } from '@/lib/weightStats';

const RANGES = [
  { value: '1m', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
] as const satisfies readonly { value: TimeRange; label: string }[];

const fmtTick = (t: number) => format(t, 'MMM d');

export function WeightCharts({ entries }: { entries: WeightEntry[] }) {
  const { units, weekStartsOn } = useSettings();
  const [range, setRange] = useState<TimeRange>('3m');
  const today = todayISO();
  const unit = weightUnit(units);

  const { daily, weekly } = useMemo(() => {
    // Moving average is computed over all data so the first points in a range aren't skewed.
    const ma = new Map(movingAverage(entries).map((m) => [m.date, m.avgKg]));
    const visible = filterByRange(entries, range, today);
    const daily = visible.map((e) => ({
      t: fromISODate(e.date).getTime(),
      weight: roundTo(toDisplayWeight(e.weightKg, units), 1),
      avg: roundTo(toDisplayWeight(ma.get(e.date) ?? e.weightKg, units), 1),
    }));
    const weekly = weeklyAverages(visible, weekStartsOn, today).map((w) => ({
      t: fromISODate(w.weekStart).getTime(),
      avg: roundTo(toDisplayWeight(w.avgKg, units), 1),
    }));
    return { daily, weekly };
  }, [entries, range, today, units, weekStartsOn]);

  return (
    <Card>
      <CardTitle>Trend</CardTitle>
      <SegmentedControl label="Time range" value={range} options={RANGES} onChange={setRange} />
      {daily.length < 2 ? (
        <p className="py-10 text-center text-sm text-muted">Log at least two weigh-ins in this range to see a chart.</p>
      ) : (
        <>
          <div className="mt-4 h-56" role="img" aria-label={`Daily weigh-ins with 7-day average, in ${unit}`}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={fmtTick} tick={chart.tick} stroke={chart.grid} minTickGap={24} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={chart.tick} stroke={chart.grid} tickFormatter={(v: number) => String(Math.round(v))} />
                <Tooltip {...chart.tooltip} labelFormatter={(t) => format(Number(t), 'EEE MMM d')} formatter={(v, name) => [`${String(v)} ${unit}`, name === 'avg' ? '7-day avg' : 'Weigh-in']} />
                <Line dataKey="weight" stroke="none" dot={{ r: 2.5, fill: chart.muted, strokeWidth: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                <Line dataKey="avg" type="monotone" stroke={chart.accent} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 flex gap-4 text-xs text-muted">
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-muted" />Weigh-ins</span>
            <span><span className="mr-1 inline-block h-0.5 w-4 bg-accent align-middle" />7-day average</span>
          </p>
          <h3 className="mt-5 text-sm font-semibold text-muted">Weekly averages</h3>
          <div className="mt-2 h-44" role="img" aria-label={`Weekly average weight, in ${unit}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="t" tickFormatter={fmtTick} tick={chart.tick} stroke={chart.grid} minTickGap={16} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={chart.tick} stroke={chart.grid} tickFormatter={(v: number) => String(Math.round(v))} allowDataOverflow />
                <Tooltip {...chart.tooltip} cursor={{ fill: 'rgba(255,255,255,0.04)' }} labelFormatter={(t) => `Week of ${format(Number(t), 'MMM d')}`} formatter={(v) => [`${String(v)} ${unit}`, 'Average']} />
                <Bar dataKey="avg" fill={chart.accent} radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}
