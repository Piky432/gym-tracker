import { format } from 'date-fns';
import { Link } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { ChevronRightIcon, ClockIcon } from '@/components/ui/Icons';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { useCompletedWorkouts } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { workoutSetCount, workoutVolume } from '@/lib/workoutStats';
import { plural } from '@/utils/plural';
import { formatDurationMin, formatVolume, workoutDurationMin } from './format';

export function HistoryPage() {
  const { data: workouts } = useCompletedWorkouts();
  const names = useExerciseMap();
  const { units } = useSettings();
  if (!workouts) return <LoadingState />;

  // Group by month (workouts are newest first).
  const groups: { month: string; items: typeof workouts }[] = [];
  for (const w of workouts) {
    const month = format(w.startedAt, 'MMMM yyyy');
    const g = groups.at(-1);
    if (g && g.month === month) g.items.push(w);
    else groups.push({ month, items: [w] });
  }

  return (
    <>
      <BackLink to="/workouts" label="Workouts" />
      <PageHeader title="History" subtitle={plural(workouts.length, 'workout')} />
      {workouts.length === 0 ? (
        <EmptyState title="No workouts yet" icon={<ClockIcon width={32} height={32} />}>
          Finished workouts show up here.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <section key={g.month}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{g.month}</h2>
              <ul className="flex flex-col gap-2">
                {g.items.map((w) => (
                  <li key={w.id}>
                    <Link to={`/workouts/history/${w.id}`}>
                      <Card className="flex items-center gap-3 py-3">
                        <div className="w-11 shrink-0 text-center">
                          <p className="text-[11px] uppercase text-muted">{format(w.startedAt, 'EEE')}</p>
                          <p className="text-xl font-bold leading-none">{format(w.startedAt, 'd')}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{w.name}</p>
                          <p className="truncate text-xs text-muted">
                            {w.exercises.map((e) => names.get(e.exerciseId)?.name ?? '?').join(', ')}
                          </p>
                          <p className="text-xs text-muted tabular-nums">
                            {formatDurationMin(workoutDurationMin(w))} · {plural(workoutSetCount(w), 'set')} ·{' '}
                            {formatVolume(workoutVolume(w), units)}
                          </p>
                        </div>
                        <ChevronRightIcon width={18} height={18} className="text-muted" />
                      </Card>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
