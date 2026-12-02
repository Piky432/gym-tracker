import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Link, useParams } from 'react-router';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from 'recharts';
import { BackLink } from '@/components/ui/BackLink';
import { Card, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { chart } from '@/components/ui/chartTheme';
import { useCompletedWorkouts } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { exerciseSessions, personalRecords } from '@/lib/workoutStats';
import { formatSetsShort } from '@/lib/workoutSession';
import { formatVolume } from '../history/format';

type Metric = 'top' | 'e1rm' | 'volume';
const METRICS = [
  { value: 'top', label: 'Top set' },
  { value: 'e1rm', label: 'Est. 1RM' },
  { value: 'volume', label: 'Volume' },
] as const satisfies readonly { value: Metric; label: string }[];

export function ExerciseProgressPage() {
  const { exerciseId = '' } = useParams();
  const exercise = useExerciseMap().get(exerciseId);
  const { data: workouts } = useCompletedWorkouts();
  const { units } = useSettings();
  const [metric, setMetric] = useState<Metric>('e1rm');
  const u = weightUnit(units);
  const disp = (kg: number) => roundTo(toDisplayWeight(kg, units), 1);

  const sessions = useMemo(() => exerciseSessions(exerciseId, workouts ?? []), [exerciseId, workouts]);
  const prs = useMemo(() => personalRecords(exerciseId, workouts ?? []), [exerciseId, workouts]);
  const data = sessions.map((s) => ({
    t: s.startedAt,
    top: disp(s.topSetKg),
    e1rm: disp(s.bestE1rmKg),
    volume: Math.round(toDisplayWeight(s.volumeKg, units)),
  }));

  if (!workouts) return <LoadingState />;

  return (
    <>
      <BackLink to="/workouts/exercises" label="Exercises" />
      <PageHeader title={exercise?.name ?? 'Exercise'} subtitle={exercise?.muscleGroup} />
      {sessions.length === 0 ? (
        <EmptyState title="No sessions yet">Log this exercise in a workout to see progress and PRs.</EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <Card className="p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">🏆 Heaviest</p>
              <p className="text-xl font-bold tabular-nums">{prs.heaviest ? `${disp(prs.heaviest.weightKg)} ${u}` : '—'}</p>
              {prs.heaviest && (
                <p className="text-xs text-muted">
                  × {prs.heaviest.reps} · {format(prs.heaviest.startedAt, 'MMM d, yyyy')}
                </p>
              )}
            </Card>
            <Card className="p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">🏆 Best est. 1RM</p>
              <p className="text-xl font-bold tabular-nums">{prs.bestE1rm ? `${disp(prs.bestE1rm.value)} ${u}` : '—'}</p>
              {prs.bestE1rm && (
                <p className="text-xs text-muted">
                  {disp(prs.bestE1rm.weightKg)} × {prs.bestE1rm.reps} · {format(prs.bestE1rm.startedAt, 'MMM d, yyyy')}
                </p>
              )}
            </Card>
          </div>

          <Card>
            <CardTitle>Progress</CardTitle>
            <SegmentedControl label="Chart metric" value={metric} options={METRICS} onChange={setMetric} />
            {data.length < 2 ? (
              <p className="py-8 text-center text-sm text-muted">Log at least two sessions to see a trend.</p>
            ) : (
              <div className="mt-4 h-56" role="img" aria-label={`${METRICS.find((m) => m.value === metric)?.label} over time`}>
                <ResponsiveContainer width="100%" height="100%">
                  {metric === 'volume' ? (
                    <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid stroke={chart.grid} vertical={false} />
                      <XAxis dataKey="t" tickFormatter={(t: number) => format(t, 'MMM d')} tick={chart.tick} stroke={chart.grid} minTickGap={20} />
                      <YAxis tick={chart.tick} stroke={chart.grid} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                      <Tooltip {...chart.tooltip} cursor={{ fill: 'rgba(255,255,255,0.04)' }} labelFormatter={(t) => format(Number(t), 'EEE MMM d')} formatter={(v) => [`${Number(v).toLocaleString()} ${u}`, 'Volume']} />
                      <Bar dataKey="volume" fill={chart.secondary} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  ) : (
                    <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid stroke={chart.grid} vertical={false} />
                      <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t: number) => format(t, 'MMM d')} tick={chart.tick} stroke={chart.grid} minTickGap={20} />
                      <YAxis domain={['auto', 'auto']} tick={chart.tick} stroke={chart.grid} />
                      <Tooltip {...chart.tooltip} labelFormatter={(t) => format(Number(t), 'EEE MMM d')} formatter={(v) => [`${String(v)} ${u}`, metric === 'top' ? 'Top set' : 'Est. 1RM']} />
                      <Line dataKey={metric} type="monotone" stroke={chart.accent} strokeWidth={2.5} dot={{ r: 3, fill: chart.accent }} isAnimationActive={false} />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
            <p className="mt-2 text-xs text-muted">
              {metric === 'e1rm' && 'Estimated 1RM uses the Epley formula: weight × (1 + reps ÷ 30), best set per session.'}
              {metric === 'top' && 'Heaviest set of each session.'}
              {metric === 'volume' && 'Sets × reps × weight per session.'}
            </p>
          </Card>

          <Card>
            <CardTitle>Rep records</CardTitle>
            <p className="mb-2 text-xs text-muted">Most reps you've done at each weight.</p>
            <ul className="grid grid-cols-3 gap-2 text-center tabular-nums">
              {prs.repRecords.slice(0, 12).map((r) => (
                <li key={r.weightKg} className="rounded-lg bg-surface-2 py-2">
                  <span className="block font-semibold">{disp(r.weightKg) || 'BW'} {disp(r.weightKg) ? u : ''}</span>
                  <span className="block text-xs text-muted">{r.reps} reps</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle>Recent sessions</CardTitle>
            <ul className="divide-y divide-border">
              {[...sessions].reverse().slice(0, 15).map((s) => (
                <li key={s.workoutId}>
                  <Link to={`/workouts/history/${s.workoutId}`} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block text-sm">{format(s.startedAt, 'EEE, MMM d')}</span>
                      <span className="block text-xs text-muted tabular-nums">{formatSetsShort(s.sets, units)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">{formatVolume(s.volumeKg, units)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
