import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Link, useNavigate, useParams } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { PencilIcon, TrashIcon } from '@/components/ui/Icons';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { repos } from '@/data';
import { useCompletedWorkouts } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { epley1RM } from '@/lib/oneRepMax';
import { roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { detectPrSets, workoutSetCount, workoutVolume, type PrKind } from '@/lib/workoutStats';
import { formatDurationMin, formatVolume, workoutDurationMin } from './format';

const PR_LABEL: Record<PrKind, string> = { weight: 'Heaviest', e1rm: 'Best e1RM', reps: 'Rep PR' };

export function WorkoutDetailPage() {
  const { workoutId = '' } = useParams();
  const navigate = useNavigate();
  const { data: workouts } = useCompletedWorkouts();
  const names = useExerciseMap();
  const { units } = useSettings();
  const [deleting, setDeleting] = useState(false);

  const w = workouts?.find((x) => x.id === workoutId);
  const prs = useMemo(() => (w && workouts ? detectPrSets(w, workouts) : new Map<string, PrKind[]>()), [w, workouts]);

  if (!workouts) return <LoadingState />;
  if (!w)
    return (
      <>
        <BackLink to="/workouts/history" label="History" />
        <EmptyState title="Workout not found" />
      </>
    );

  const u = weightUnit(units);
  const disp = (kg: number) => roundTo(toDisplayWeight(kg, units), 1);

  return (
    <>
      <BackLink to="/workouts/history" label="History" />
      <header className="pb-4 pt-2">
        <h1 className="text-2xl font-bold">{w.name}</h1>
        <p className="text-sm text-muted">
          {format(w.startedAt, 'EEEE, MMMM d, yyyy · h:mm a')}
          {w.endedAt && ` – ${format(w.endedAt, 'h:mm a')}`}
        </p>
      </header>
      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        {[
          ['Duration', formatDurationMin(workoutDurationMin(w))],
          ['Sets', String(workoutSetCount(w))],
          ['Volume', formatVolume(workoutVolume(w), units)],
        ].map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
            <p className="text-lg font-bold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>
      {prs.size > 0 && (
        <p className="mb-3 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent">
          🏆 {prs.size} personal record{prs.size === 1 ? '' : 's'} this session
        </p>
      )}
      <div className="flex flex-col gap-3">
        {w.exercises.map((e) => {
          const ex = names.get(e.exerciseId);
          return (
            <Card key={e.id}>
              <Link to={`/workouts/exercises/${e.exerciseId}`} className="font-semibold hover:underline">
                {ex?.name ?? 'Unknown exercise'}
              </Link>
              <table className="mt-2 w-full text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-[11px] uppercase text-muted">
                    <th className="w-10 py-1 font-medium">Set</th>
                    <th className="py-1 font-medium">{u} × reps</th>
                    <th className="py-1 text-right font-medium">e1RM</th>
                  </tr>
                </thead>
                <tbody>
                  {e.sets.map((s, i) => {
                    const kinds = prs.get(s.id);
                    return (
                      <tr key={s.id} className="border-t border-border">
                        <td className="py-1.5 text-muted">{i + 1}</td>
                        <td className="py-1.5">
                          {disp(s.weightKg)} × {s.reps}
                          {s.rpe !== undefined && <span className="ml-2 text-xs text-muted">RPE {s.rpe}</span>}
                          {kinds && (
                            <span className="ml-2 text-xs text-accent">🏆 {kinds.map((k) => PR_LABEL[k]).join(', ')}</span>
                          )}
                          {s.note && <span className="block text-xs text-muted">{s.note}</span>}
                        </td>
                        <td className="py-1.5 text-right text-muted">{disp(epley1RM(s.weightKg, s.reps)) || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Link to={`/workouts/history/${w.id}/edit`}>
          <Button variant="secondary" block>
            <PencilIcon width={16} height={16} /> Edit
          </Button>
        </Link>
        <Button variant="danger" onClick={() => setDeleting(true)}>
          <TrashIcon width={16} height={16} /> Delete
        </Button>
      </div>
      <ConfirmDialog
        open={deleting}
        title="Delete this workout?"
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(false)}
        onConfirm={() => void repos.workouts.delete(w.id).then(() => navigate('/workouts/history', { replace: true }))}
        message="This removes it from your history, charts and PRs. It can't be undone."
      />
    </>
  );
}
