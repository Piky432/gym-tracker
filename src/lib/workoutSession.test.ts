import { describe, expect, it } from 'vitest';
import type { SplitDay, Workout } from '@/data/types';
import {
  countUnticked,
  editSetWithCarry,
  exercisesFromDay,
  finishWorkout,
  formatSetsShort,
  lastPerformance,
  nextSet,
  planSets,
} from './workoutSession';
import { lbToKg } from './units';

let n = 0;
const id = () => `id${n++}`;
// Pass null for an unticked set (an explicit `undefined` would trigger the default).
const set = (weightKg: number, reps: number, loggedAt: number | null = 1) => ({
  id: id(),
  weightKg,
  reps,
  loggedAt: loggedAt ?? undefined,
});
const workout = (wid: string, startedAt: number, exs: [string, ReturnType<typeof set>[]][], status: Workout['status'] = 'completed'): Workout => ({
  id: wid,
  status,
  name: wid,
  startedAt,
  updatedAt: startedAt,
  exercises: exs.map(([exerciseId, sets]) => ({ id: id(), exerciseId, sets })),
});

const history = [
  workout('w1', 100, [['bench', [set(80, 8), set(80, 7)]]]),
  workout('w2', 300, [['squat', [set(100, 5)]]]),
  workout('w3', 200, [['bench', [set(82.5, 8), set(82.5, 6), set(80, 6)]]]),
  workout('draft', 400, [['bench', [set(90, 1)]]], 'draft'),
];

describe('lastPerformance', () => {
  it('finds the most recent completed session containing the exercise', () => {
    expect(lastPerformance('bench', history)?.workout.id).toBe('w3');
    expect(lastPerformance('squat', history)?.sets).toHaveLength(1);
    expect(lastPerformance('deadlift', history)).toBeNull();
  });
  it('can exclude a workout and only look before a time', () => {
    expect(lastPerformance('bench', history, 'w3')?.workout.id).toBe('w1');
    expect(lastPerformance('bench', history, undefined, 200)?.workout.id).toBe('w1');
  });
});

describe('formatSetsShort', () => {
  it('formats in display units and marks bodyweight', () => {
    expect(formatSetsShort([set(lbToKg(185), 8), set(lbToKg(185), 7)], 'imperial')).toBe('185×8, 185×7');
    expect(formatSetsShort([set(0, 12)], 'metric')).toBe('BW×12');
  });
});

describe('planSets', () => {
  it('prefills from last time, repeating the last set if the template has more sets', () => {
    const last = [set(80, 8), set(75, 10)];
    const p = planSets(3, 6, last, id);
    expect(p.map((s) => [s.weightKg, s.reps, s.loggedAt])).toEqual([
      [80, 8, undefined],
      [75, 10, undefined],
      [75, 10, undefined],
    ]);
  });
  it('falls back to rep minimum with no history and always plans at least one set', () => {
    expect(planSets(2, 6, undefined, id).map((s) => [s.weightKg, s.reps])).toEqual([[0, 6], [0, 6]]);
    expect(planSets(0, 6, undefined, id)).toHaveLength(1);
  });
});

describe('exercisesFromDay', () => {
  it('builds a session from a template', () => {
    const day: SplitDay = {
      id: 'd',
      name: 'Push',
      isRest: false,
      exercises: [{ id: 't', exerciseId: 'bench', targetSets: 3, repMin: 6, repMax: 10 }],
    };
    const [ex] = exercisesFromDay(day, history, id);
    expect(ex?.target).toEqual({ sets: 3, repMin: 6, repMax: 10 });
    expect(ex?.sets.map((s) => s.weightKg)).toEqual([82.5, 82.5, 80]);
  });
});

describe('nextSet', () => {
  it('copies the previous set, unticked', () => {
    const s = nextSet([set(80, 8, 5)], id);
    expect(s).toMatchObject({ weightKg: 80, reps: 8 });
    expect(s.loggedAt).toBeUndefined();
    expect(nextSet([], id)).toMatchObject({ weightKg: 0, reps: 0 });
  });
});

describe('finishWorkout', () => {
  const draft = workout('d', 0, [
    ['bench', [set(80, 8, 10), set(80, 8, null), set(80, 0, null)]],
    ['fly', [set(20, 12, null)]],
  ], 'draft');

  it('counts unticked sets with reps', () => {
    expect(countUnticked(draft)).toBe(2);
  });

  it("'ticked' keeps only ticked sets and drops empty exercises", () => {
    const w = finishWorkout(draft, 'ticked', 999);
    expect(w.status).toBe('completed');
    expect(w.endedAt).toBe(999);
    expect(w.exercises).toHaveLength(1);
    expect(w.exercises[0]!.sets).toHaveLength(1);
  });

  it("'all' ticks every set with reps and drops 0-rep sets", () => {
    const w = finishWorkout(draft, 'all', 999);
    expect(w.exercises.map((e) => e.sets.length)).toEqual([2, 1]);
    expect(w.exercises.flatMap((e) => e.sets).every((s) => s.loggedAt !== undefined)).toBe(true);
  });

  it('keeps an existing end time when re-saving an edited workout', () => {
    expect(finishWorkout({ ...draft, endedAt: 50 }, 'all', 999).endedAt).toBe(50);
  });
});

describe('editSetWithCarry', () => {
  const sets = [
    { id: 'a', weightKg: 0, reps: 6, loggedAt: undefined },
    { id: 'b', weightKg: 0, reps: 6, loggedAt: undefined },
    { id: 'c', weightKg: 40, reps: 6, loggedAt: undefined },
    { id: 'd', weightKg: 0, reps: 6, loggedAt: 5 },
  ];
  it('carries weight to later unticked sets with the same old value', () => {
    const r = editSetWithCarry(sets, 'a', { weightKg: 50 });
    expect(r.map((s) => s.weightKg)).toEqual([50, 50, 40, 0]);
  });
  it('does not touch earlier sets and carries reps the same way', () => {
    const r = editSetWithCarry(sets, 'b', { reps: 8 });
    expect(r.map((s) => s.reps)).toEqual([6, 8, 8, 6]);
  });
  it('does not carry non-numeric edits', () => {
    const r = editSetWithCarry(sets, 'a', { note: 'x' });
    expect(r.map((s) => s.note)).toEqual(['x', undefined, undefined, undefined]);
  });
});
