import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/Card';
import { Trend } from '@/components/ui/Trend';
import { useCompletedWorkouts, useProfile, useWeights } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { todayISO, weekStartISO } from '@/lib/dates';
import { formatWeight, formatWeightDelta } from '@/lib/units';
import { trendTone, weeklyAverages } from '@/lib/weightStats';
import { weeklySummary } from '@/lib/workoutStats';
import { plural } from '@/utils/plural';

export function WeekAtAGlance() {
  const { units, weekStartsOn } = useSettings();
  const { data: workouts } = useCompletedWorkouts();
  const { data: weights } = useWeights();
  const { data: profile } = useProfile();
  const exercises = useExerciseMap();
  const today = todayISO();
  if (!workouts || !weights) return <Card className="h-28 animate-pulse" aria-busy="true" />;

  const summary = weeklySummary(workouts, exercises, today, weekStartsOn);
  const week = weeklyAverages(weights, weekStartsOn, today).find((w) => w.weekStart === weekStartISO(today, weekStartsOn));

  return (
    <Card>
      <CardTitle>This week</CardTitle>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/workouts" className="rounded-xl bg-surface-2 p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Workouts</p>
          <p className="text-2xl font-bold tabular-nums">{summary.workouts}</p>
          <p className="text-xs text-muted">{plural(summary.sets, 'set')}</p>
        </Link>
        <Link to="/weight" className="rounded-xl bg-surface-2 p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Avg weight</p>
          {week ? (
            <>
              <p className="text-2xl font-bold tabular-nums">{formatWeight(week.avgKg, units)}</p>
              <p className="text-xs text-muted">
                {week.daysLogged}/7 days
                {week.changeKg !== null && (
                  <>
                    {' · '}
                    <Trend delta={week.changeKg} tone={trendTone(week.changeKg, profile?.goal)} label={formatWeightDelta(week.changeKg, units)} />
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">No weigh-ins yet</p>
          )}
        </Link>
      </div>
    </Card>
  );
}
