/** Pure helpers for building and finishing workout sessions. */
import type { SetEntry, SplitDay, UnitSystem, Workout, WorkoutExercise } from '@/data/types';
import { roundTo, toDisplayWeight } from './units';

export type IdFn = () => string;
const defaultId: IdFn = () => crypto.randomUUID();

/**
 * The most recent completed session's sets for an exercise.
 * `completed` may be in any order; `excludeWorkoutId` skips the workout being edited.
 */
export function lastPerformance(
  exerciseId: string,
  completed: readonly Workout[],
  excludeWorkoutId?: string,
  before?: number,
): { workout: Workout; sets: SetEntry[] } | null {
  let best: { workout: Workout; sets: SetEntry[] } | null = null;
  for (const w of completed) {
    if (w.status !== 'completed' || w.id === excludeWorkoutId) continue;
    if (before !== undefined && w.startedAt >= before) continue;
    if (best && w.startedAt <= best.workout.startedAt) continue;
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    if (sets.length) best = { workout: w, sets };
  }
  return best;
}

/** "185×8, 185×7, 185×6" in the user's units. */
export function formatSetsShort(sets: readonly SetEntry[], units: UnitSystem): string {
  return sets
    .map((s) => {
      const w = roundTo(toDisplayWeight(s.weightKg, units), 1);
      return w === 0 ? `BW×${s.reps}` : `${w}×${s.reps}`;
    })
    .join(', ');
}

/** Planned (unticked) sets prefilled from last time, falling back to the template's minimum reps. */
export function planSets(
  targetSets: number,
  repMin: number,
  last: readonly SetEntry[] | undefined,
  id: IdFn = defaultId,
): SetEntry[] {
  const count = Math.max(1, targetSets);
  return Array.from({ length: count }, (_, i) => {
    const prev = last?.[i] ?? last?.[last.length - 1];
    return { id: id(), weightKg: prev?.weightKg ?? 0, reps: prev?.reps ?? repMin };
  });
}

export function exercisesFromDay(day: SplitDay, completed: readonly Workout[], id: IdFn = defaultId): WorkoutExercise[] {
  return day.exercises.map((t) => ({
    id: id(),
    exerciseId: t.exerciseId,
    target: { sets: t.targetSets, repMin: t.repMin, repMax: t.repMax },
    sets: planSets(t.targetSets, t.repMin, lastPerformance(t.exerciseId, completed)?.sets, id),
  }));
}

/** A new exercise added mid-session: one planned set based on last time. */
export function newSessionExercise(exerciseId: string, completed: readonly Workout[], id: IdFn = defaultId): WorkoutExercise {
  const last = lastPerformance(exerciseId, completed)?.sets;
  return { id: id(), exerciseId, sets: planSets(last?.length ?? 1, 8, last, id) };
}

/** Copy of the previous set's weight and reps (unticked), or an empty set. */
export function nextSet(sets: readonly SetEntry[], id: IdFn = defaultId): SetEntry {
  const prev = sets[sets.length - 1];
  return { id: id(), weightKg: prev?.weightKg ?? 0, reps: prev?.reps ?? 0 };
}

export function countUnticked(w: Workout): number {
  return w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.loggedAt === undefined && s.reps > 0).length, 0);
}

export function countTicked(w: Workout): number {
  return w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.loggedAt !== undefined).length, 0);
}

/**
 * Completes a session. `mode: 'all'` ticks every set with reps > 0; `'ticked'` keeps only ticked sets.
 * Sets with 0 reps and exercises with no remaining sets are dropped.
 */
export function finishWorkout(w: Workout, mode: 'all' | 'ticked', now: number): Workout {
  const exercises = w.exercises
    .map((e) => ({
      ...e,
      sets: e.sets
        .filter((s) => s.reps > 0 && (mode === 'all' || s.loggedAt !== undefined))
        .map((s) => (s.loggedAt === undefined ? { ...s, loggedAt: now } : s)),
    }))
    .filter((e) => e.sets.length > 0);
  return { ...w, exercises, status: 'completed', endedAt: w.endedAt ?? now, updatedAt: now };
}

/**
 * Applies an edit to one set and carries weight/reps changes forward to later *unticked*
 * sets that still had the old value — so fixing set 1's weight also fixes the planned sets below.
 */
export function editSetWithCarry(sets: readonly SetEntry[], setId: string, patch: Partial<SetEntry>): SetEntry[] {
  const idx = sets.findIndex((s) => s.id === setId);
  const original = sets[idx];
  if (!original) return [...sets];
  return sets.map((s, i) => {
    if (i === idx) return { ...s, ...patch };
    if (i < idx || s.loggedAt !== undefined) return s;
    const next = { ...s };
    if (patch.weightKg !== undefined && s.weightKg === original.weightKg) next.weightKg = patch.weightKg;
    if (patch.reps !== undefined && s.reps === original.reps) next.reps = patch.reps;
    return next;
  });
}
