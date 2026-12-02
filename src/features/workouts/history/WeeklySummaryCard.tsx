import { format } from 'date-fns';
import { Card, CardTitle } from '@/components/ui/Card';
import { useCompletedWorkouts } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate, todayISO } from '@/lib/dates';
import { weeklySummary } from '@/lib/workoutStats';
import { formatVolume } from './format';

export function WeeklySummaryCard() {
  const { data: workouts } = useCompletedWorkouts();
  const exercises = useExerciseMap();
  const { units, weekStartsOn } = useSettings();
  if (!workouts) return null;
  const s = weeklySummary(workouts, exercises, todayISO(), weekStartsOn);
  const max = Math.max(1, ...s.setsByMuscle.map((m) => m.sets));

  return (
    <Card>
      <CardTitle>
        This week · {format(fromISODate(s.weekStart), 'MMM d')}–{format(fromISODate(s.weekEnd), 'MMM d')}
      </CardTitle>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Workouts" value={String(s.workouts)} />
        <Stat label="Sets" value={String(s.sets)} />
        <Stat label="Volume" value={formatVolume(s.volumeKg, units)} />
      </dl>
      {s.setsByMuscle.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Sets per muscle group</h3>
          <ul className="flex flex-col gap-1.5">
            {s.setsByMuscle.map((m) => (
              <li key={m.group} className="flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 text-muted">{m.group}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(m.sets / max) * 100}%` }} />
                </span>
                <span className="w-6 text-right tabular-nums">{m.sets}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-2">
      <dt className="text-[11px] uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}
