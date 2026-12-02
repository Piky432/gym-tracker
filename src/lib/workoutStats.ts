/** Pure statistics over workouts: volume, per-exercise progress, personal records, weekly summary. */
import type { Exercise, MuscleGroup, SetEntry, WeekStartDay, Workout } from '@/data/types';
import { addDaysISO, toISODate, weekStartISO } from './dates';
import { epley1RM } from './oneRepMax';

/** Sets that count toward stats: completed workouts store only done sets; drafts need a tick. */
const countable = (s: SetEntry, w: Workout): boolean => s.reps > 0 && (w.status === 'completed' || s.loggedAt !== undefined);

export const setVolume = (s: SetEntry): number => s.weightKg * s.reps;

export function workoutVolume(w: Workout): number {
  return w.exercises.reduce((sum, e) => sum + e.sets.filter((s) => countable(s, w)).reduce((a, s) => a + setVolume(s), 0), 0);
}

export function workoutSetCount(w: Workout): number {
  return w.exercises.reduce((n, e) => n + e.sets.filter((s) => countable(s, w)).length, 0);
}

export interface ExerciseSession {
  workoutId: string;
  startedAt: number;
  topSetKg: number;
  topSetReps: number;
  bestE1rmKg: number;
  volumeKg: number;
  sets: SetEntry[];
}

/** One entry per completed workout that includes the exercise, oldest first. */
export function exerciseSessions(exerciseId: string, workouts: readonly Workout[]): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  for (const w of workouts) {
    if (w.status !== 'completed') continue;
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets).filter((s) => s.reps > 0);
    if (!sets.length) continue;
    let top = sets[0]!;
    for (const s of sets) if (s.weightKg > top.weightKg || (s.weightKg === top.weightKg && s.reps > top.reps)) top = s;
    out.push({
      workoutId: w.id,
      startedAt: w.startedAt,
      topSetKg: top.weightKg,
      topSetReps: top.reps,
      bestE1rmKg: Math.max(...sets.map((s) => epley1RM(s.weightKg, s.reps))),
      volumeKg: sets.reduce((a, s) => a + setVolume(s), 0),
      sets,
    });
  }
  return out.sort((a, b) => a.startedAt - b.startedAt);
}

export interface RecordRef {
  weightKg: number;
  reps: number;
  value: number;
  startedAt: number;
  workoutId: string;
}

export interface PersonalRecords {
  heaviest: RecordRef | null;
  bestE1rm: RecordRef | null;
  /** Most reps ever done at each weight, heaviest weight first. */
  repRecords: { weightKg: number; reps: number; startedAt: number }[];
}

/** Weight key rounded to grams so 185 lb entered twice compares equal despite float noise. */
const wKey = (kg: number): number => Math.round(kg * 1000) / 1000;

export function personalRecords(exerciseId: string, workouts: readonly Workout[]): PersonalRecords {
  let heaviest: RecordRef | null = null;
  let bestE1rm: RecordRef | null = null;
  const reps = new Map<number, { weightKg: number; reps: number; startedAt: number }>();
  for (const s of exerciseSessions(exerciseId, workouts)) {
    for (const set of s.sets) {
      const ref = { weightKg: set.weightKg, reps: set.reps, startedAt: s.startedAt, workoutId: s.workoutId };
      if (set.weightKg > 0 && (!heaviest || set.weightKg > heaviest.weightKg)) heaviest = { ...ref, value: set.weightKg };
      const e = epley1RM(set.weightKg, set.reps);
      if (e > 0 && (!bestE1rm || e > bestE1rm.value)) bestE1rm = { ...ref, value: e };
      const k = wKey(set.weightKg);
      const prev = reps.get(k);
      if (!prev || set.reps > prev.reps) reps.set(k, { weightKg: set.weightKg, reps: set.reps, startedAt: s.startedAt });
    }
  }
  return { heaviest, bestE1rm, repRecords: [...reps.values()].sort((a, b) => b.weightKg - a.weightKg) };
}

export type PrKind = 'weight' | 'e1rm' | 'reps';

/**
 * Which sets in `workout` set a new PR versus `history` (completed workouts that started earlier).
 * Sets are processed in order, so within one session only the set that first beats a record is flagged.
 * Exercises with no prior history never get PRs (everything would trivially be a record).
 * Rep PRs only count at weights you've lifted before.
 */
export function detectPrSets(workout: Workout, history: readonly Workout[]): Map<string, PrKind[]> {
  const earlier = history.filter((w) => w.status === 'completed' && w.id !== workout.id && w.startedAt < workout.startedAt);
  const result = new Map<string, PrKind[]>();
  const byExercise = new Map<string, SetEntry[]>();
  for (const e of workout.exercises) {
    const list = byExercise.get(e.exerciseId) ?? [];
    list.push(...e.sets.filter((s) => countable(s, workout)));
    byExercise.set(e.exerciseId, list);
  }
  for (const [exerciseId, sets] of byExercise) {
    const pr = personalRecords(exerciseId, earlier);
    if (!pr.heaviest && !pr.bestE1rm && pr.repRecords.length === 0) continue;
    let heaviest = pr.heaviest?.weightKg ?? 0;
    let best = pr.bestE1rm?.value ?? 0;
    const repsAt = new Map(pr.repRecords.map((r) => [wKey(r.weightKg), r.reps]));
    for (const s of sets) {
      const kinds: PrKind[] = [];
      if (s.weightKg > heaviest && s.weightKg > 0) {
        kinds.push('weight');
        heaviest = s.weightKg;
      }
      const e = epley1RM(s.weightKg, s.reps);
      if (e > best) {
        kinds.push('e1rm');
        best = e;
      }
      const k = wKey(s.weightKg);
      const prevReps = repsAt.get(k);
      if (prevReps !== undefined && s.reps > prevReps) kinds.push('reps');
      if (prevReps === undefined || s.reps > prevReps) repsAt.set(k, s.reps);
      if (kinds.length) result.set(s.id, kinds);
    }
  }
  return result;
}

export interface WeeklySummary {
  weekStart: string;
  weekEnd: string;
  workouts: number;
  sets: number;
  volumeKg: number;
  setsByMuscle: { group: MuscleGroup; sets: number }[];
}

export function weeklySummary(
  workouts: readonly Workout[],
  exercises: ReadonlyMap<string, Exercise>,
  today: string,
  weekStartsOn: WeekStartDay,
): WeeklySummary {
  const weekStart = weekStartISO(today, weekStartsOn);
  const weekEnd = addDaysISO(weekStart, 6);
  const inWeek = workouts.filter((w) => {
    if (w.status !== 'completed') return false;
    const d = toISODate(new Date(w.startedAt));
    return d >= weekStart && d <= weekEnd;
  });
  const muscle = new Map<MuscleGroup, number>();
  let sets = 0;
  let volumeKg = 0;
  for (const w of inWeek) {
    for (const e of w.exercises) {
      const n = e.sets.filter((s) => countable(s, w)).length;
      sets += n;
      const g = exercises.get(e.exerciseId)?.muscleGroup;
      if (g && n) muscle.set(g, (muscle.get(g) ?? 0) + n);
    }
    volumeKg += workoutVolume(w);
  }
  return {
    weekStart,
    weekEnd,
    workouts: inWeek.length,
    sets,
    volumeKg,
    setsByMuscle: [...muscle.entries()].map(([group, n]) => ({ group, sets: n })).sort((a, b) => b.sets - a.sets),
  };
}
