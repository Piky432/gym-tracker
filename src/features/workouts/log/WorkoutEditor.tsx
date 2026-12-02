import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PlusIcon } from '@/components/ui/Icons';
import type { Workout, WorkoutExercise } from '@/data/types';
import { useCompletedWorkouts } from '@/hooks/data';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { useSettings } from '@/hooks/settingsContext';
import { lastPerformance, newSessionExercise, planSets } from '@/lib/workoutSession';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { ExerciseLogCard } from './ExerciseLogCard';

/**
 * Editable workout session. In draft mode every change is persisted immediately via `persist`
 * (so closing the app mid-workout loses nothing); in edit mode the parent saves explicitly.
 */
export function WorkoutEditor({
  workout,
  onChange,
  header,
  footer,
  onSetLogged,
  prSetIds,
}: {
  workout: Workout;
  onChange: (w: Workout) => void;
  header?: ReactNode;
  footer?: ReactNode;
  onSetLogged?: () => void;
  prSetIds?: ReadonlySet<string>;
}) {
  const { units } = useSettings();
  const names = useExerciseMap();
  const { data: completed = [] } = useCompletedWorkouts();
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; id: string } | null>(null);
  const update = (fn: (w: Workout) => Workout) => onChange(fn(workout));
  const updateEx = (id: string, fn: (e: WorkoutExercise) => WorkoutExercise) =>
    update((w) => ({ ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) }));

  // "Last time" compares against sessions before this one (relevant when editing past workouts).
  const lastSets = useMemo(() => {
    const m = new Map<string, WorkoutExercise['sets']>();
    for (const e of workout.exercises) {
      const lp = lastPerformance(e.exerciseId, completed, workout.id, workout.startedAt);
      if (lp) m.set(e.exerciseId, lp.sets);
    }
    return m;
  }, [workout.exercises, workout.id, workout.startedAt, completed]);

  return (
    <div className="flex flex-col gap-3">
      {header}
      {workout.exercises.length === 0 && (
        <Card className="text-center text-sm text-muted">No exercises yet. Add one to start logging.</Card>
      )}
      {workout.exercises.map((ex, i) => (
        <ExerciseLogCard
          key={ex.id}
          ex={ex}
          exercise={names.get(ex.exerciseId)}
          units={units}
          lastSets={lastSets.get(ex.exerciseId)}
          prSetIds={prSetIds}
          isFirst={i === 0}
          isLast={i === workout.exercises.length - 1}
          onChange={(fn) => updateEx(ex.id, fn)}
          onSetLogged={onSetLogged}
          onMove={(dir) =>
            update((w) => {
              const arr = [...w.exercises];
              const j = i + dir;
              if (j < 0 || j >= arr.length) return w;
              [arr[i], arr[j]] = [arr[j]!, arr[i]!];
              return { ...w, exercises: arr };
            })
          }
          onSwap={() => setPicker({ mode: 'swap', id: ex.id })}
          onRemove={() => update((w) => ({ ...w, exercises: w.exercises.filter((e) => e.id !== ex.id) }))}
        />
      ))}
      <Button variant="secondary" size="lg" onClick={() => setPicker({ mode: 'add' })}>
        <PlusIcon width={18} height={18} /> Add exercise
      </Button>
      {footer}

      {picker && (
        <ExercisePicker
          title={picker.mode === 'swap' ? 'Swap exercise' : 'Add exercise'}
          excludeIds={workout.exercises.map((e) => e.exerciseId)}
          onClose={() => setPicker(null)}
          onPick={(picked) => {
            if (picker.mode === 'add') {
              update((w) => ({ ...w, exercises: [...w.exercises, newSessionExercise(picked.id, completed)] }));
            } else {
              const last = lastPerformance(picked.id, completed)?.sets;
              updateEx(picker.id, (e) => {
                // Keep ticked sets as they are; re-plan unticked ones from the new exercise's history.
                const ticked = e.sets.filter((s) => s.loggedAt !== undefined);
                const planned = planSets(e.sets.length - ticked.length, e.target?.repMin ?? 8, last);
                return { ...e, exerciseId: picked.id, sets: e.sets.length - ticked.length > 0 ? [...ticked, ...planned] : ticked };
              });
            }
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
