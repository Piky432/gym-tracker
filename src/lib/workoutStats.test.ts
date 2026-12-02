import { describe, expect, it } from 'vitest';
import type { Exercise, Workout } from '@/data/types';
import { detectPrSets, exerciseSessions, personalRecords, weeklySummary, workoutSetCount, workoutVolume } from './workoutStats';

let n = 0;
const s = (weightKg: number, reps: number, loggedAt: number | null = 1) => ({ id: `s${n++}`, weightKg, reps, loggedAt: loggedAt ?? undefined });
const w = (id: string, startedAt: number, exs: [string, ReturnType<typeof s>[]][], status: Workout['status'] = 'completed'): Workout => ({
  id, status, name: id, startedAt, updatedAt: startedAt,
  exercises: exs.map(([exerciseId, sets]) => ({ id: `e${n++}`, exerciseId, sets })),
});

describe('volume and set counts', () => {
  it('sums weight × reps', () => {
    const x = w('a', 0, [['bench', [s(100, 5), s(100, 5)]], ['curl', [s(20, 10)]]]);
    expect(workoutVolume(x)).toBe(1200);
    expect(workoutSetCount(x)).toBe(3);
  });
  it('ignores unticked sets in drafts', () => {
    const x = w('a', 0, [['bench', [s(100, 5), s(100, 5, null)]]], 'draft');
    expect(workoutVolume(x)).toBe(500);
    expect(workoutSetCount(x)).toBe(1);
  });
});

describe('exerciseSessions', () => {
  it('summarises each session oldest first', () => {
    const ws = [
      w('b', 200, [['bench', [s(100, 5), s(105, 3), s(105, 4)]]]),
      w('a', 100, [['bench', [s(95, 8)]], ['squat', [s(140, 5)]]]),
      w('c', 300, [['squat', [s(140, 5)]]]),
    ];
    const ss = exerciseSessions('bench', ws);
    expect(ss.map((x) => x.workoutId)).toEqual(['a', 'b']);
    expect(ss[1]).toMatchObject({ topSetKg: 105, topSetReps: 4, volumeKg: 500 + 315 + 420 });
    expect(ss[1]!.bestE1rmKg).toBeCloseTo(105 * (1 + 4 / 30), 6); // 119 beats 100×5 (116.7)
  });
});

describe('personalRecords', () => {
  const ws = [
    w('a', 100, [['bench', [s(100, 8), s(100, 6)]]]),
    w('b', 200, [['bench', [s(110, 2), s(100, 10)]]]),
  ];
  it('finds heaviest, best e1RM and rep records', () => {
    const pr = personalRecords('bench', ws);
    expect(pr.heaviest).toMatchObject({ weightKg: 110, reps: 2, workoutId: 'b' });
    expect(pr.bestE1rm?.value).toBeCloseTo(100 * (1 + 10 / 30), 6);
    expect(pr.repRecords).toEqual([
      { weightKg: 110, reps: 2, startedAt: 200 },
      { weightKg: 100, reps: 10, startedAt: 200 },
    ]);
  });
  it('is empty with no history', () => {
    expect(personalRecords('deadlift', ws)).toEqual({ heaviest: null, bestE1rm: null, repRecords: [] });
  });
  it('treats float-noisy equal weights as the same weight', () => {
    const lb185 = 185 * 0.45359237;
    const pr = personalRecords('x', [w('a', 1, [['x', [s(lb185, 5), s(lb185 + 1e-9, 7)]]])]);
    expect(pr.repRecords).toHaveLength(1);
    expect(pr.repRecords[0]!.reps).toBe(7);
  });
});

describe('detectPrSets', () => {
  // Best e1RM in history: 100×6 = 120.
  const history = [w('h', 100, [['bench', [s(100, 6), s(90, 8)]]])];

  it('flags a heavier weight once per session', () => {
    const a = s(105, 3);
    const b = s(105, 3);
    const cur = w('cur', 200, [['bench', [a, b]]]);
    const prs = detectPrSets(cur, history);
    expect(prs.get(a.id)).toContain('weight');
    expect(prs.has(b.id)).toBe(false);
  });

  it('flags rep PRs only at weights done before', () => {
    const more = s(90, 9);
    const fresh = s(80, 12); // never done 80 before, and e1RM 112 < 120
    const prs = detectPrSets(w('cur', 200, [['bench', [more, fresh]]]), history);
    expect(prs.get(more.id)).toEqual(['reps']);
    expect(prs.has(fresh.id)).toBe(false);
  });

  it('flags an e1RM PR without a weight PR', () => {
    const set = s(100, 7);
    expect(detectPrSets(w('cur', 200, [['bench', [set]]]), history).get(set.id)).toEqual(['e1rm', 'reps']);
  });

  it('never flags exercises with no history, unticked sets, or later sessions', () => {
    const first = s(50, 5);
    const unticked = s(200, 5, null);
    const draft = w('cur', 200, [['ohp', [first]], ['bench', [unticked]]], 'draft');
    expect(detectPrSets(draft, history).size).toBe(0);
    // History that started after the workout doesn't count against it.
    const old = w('old', 50, [['bench', [s(100, 5)]]]);
    expect(detectPrSets(old, [...history, old]).size).toBe(0);
  });
});

describe('weeklySummary', () => {
  const exercises = new Map<string, Exercise>([
    ['bench', { id: 'bench', name: 'Bench', muscleGroup: 'Chest', isCustom: false }],
    ['row', { id: 'row', name: 'Row', muscleGroup: 'Back', isCustom: false }],
  ]);
  // 2026-11-30 is a Monday.
  const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 18).getTime();
  const ws = [
    w('mon', at(2026, 11, 30), [['bench', [s(100, 5), s(100, 5)]], ['row', [s(80, 8)]]]),
    w('wed', at(2026, 12, 2), [['bench', [s(100, 5)]]]),
    w('prevSun', at(2026, 11, 29), [['row', [s(80, 8)]]]),
    w('draft', at(2026, 12, 1), [['row', [s(80, 8)]]], 'draft'),
  ];
  it('counts workouts, sets per muscle and volume for the current week', () => {
    const r = weeklySummary(ws, exercises, '2026-12-03', 1);
    expect(r).toMatchObject({ weekStart: '2026-11-30', weekEnd: '2026-12-06', workouts: 2, sets: 4, volumeKg: 1500 + 640 });
    expect(r.setsByMuscle).toEqual([{ group: 'Chest', sets: 3 }, { group: 'Back', sets: 1 }]);
  });
  it('respects the week start day', () => {
    expect(weeklySummary(ws, exercises, '2026-12-03', 0).workouts).toBe(3);
  });
});
