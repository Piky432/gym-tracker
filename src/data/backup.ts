/** Backup (de)serialisation: zod validation for imports and CSV generation for exports. */
import { z } from 'zod';
import { kgToLb, roundTo } from '@/lib/units';
import { MUSCLE_GROUPS, type BackupData, type Exercise, type WeightEntry, type Workout } from './types';

const id = z.string().min(1);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const positive = z.number().finite().nonnegative();

const settingsSchema = z.object({
  id: z.literal('app'),
  units: z.enum(['imperial', 'metric']),
  weekStartsOn: z.union([0, 1, 2, 3, 4, 5, 6].map((n) => z.literal(n)) as [
    z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>, z.ZodLiteral<3>, z.ZodLiteral<4>, z.ZodLiteral<5>, z.ZodLiteral<6>,
  ]),
  restTimerSec: z.number().int().min(0),
  restTimerAuto: z.boolean(),
});

const profileSchema = z.object({
  id: z.literal('me'),
  sex: z.enum(['male', 'female']),
  age: z.number().int().positive(),
  heightCm: z.number().positive(),
  weightKg: z.number().positive(),
  useTrackerWeight: z.boolean(),
  activity: z.union([z.literal(1.2), z.literal(1.375), z.literal(1.55), z.literal(1.725), z.literal(1.9)]),
  goal: z.enum(['cut', 'maintain', 'bulk']),
  cutRate: z.enum(['mild', 'moderate', 'aggressive']),
  bulkRate: z.enum(['lean', 'standard']),
  bodyFatPct: z.number().min(1).max(70).optional(),
  bmrFormula: z.enum(['mifflin', 'katch']).optional(),
  proteinGPerLb: z.number().optional(),
  fatPct: z.number().optional(),
});

const weightSchema = z.object({
  id,
  date: isoDate,
  weightKg: z.number().positive(),
  note: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const exerciseSchema = z.object({
  id,
  name: z.string().min(1),
  muscleGroup: z.enum(MUSCLE_GROUPS as unknown as [string, ...string[]]),
  isCustom: z.boolean(),
});

const splitSchema = z.object({
  id,
  name: z.string(),
  isActive: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
  days: z.array(
    z.object({
      id,
      name: z.string(),
      isRest: z.boolean(),
      exercises: z.array(
        z.object({
          id,
          exerciseId: id,
          targetSets: z.number().int().min(0),
          repMin: z.number().int().min(0),
          repMax: z.number().int().min(0),
        }),
      ),
    }),
  ),
});

const workoutSchema = z.object({
  id,
  status: z.enum(['draft', 'completed']),
  name: z.string(),
  splitId: z.string().optional(),
  splitDayId: z.string().optional(),
  startedAt: z.number(),
  endedAt: z.number().optional(),
  updatedAt: z.number(),
  exercises: z.array(
    z.object({
      id,
      exerciseId: id,
      note: z.string().optional(),
      target: z
        .object({ sets: z.number().int().min(0), repMin: z.number().int().min(0), repMax: z.number().int().min(0) })
        .optional(),
      sets: z.array(
        z.object({
          id,
          weightKg: positive,
          reps: z.number().int().min(0),
          rpe: z.number().min(0).max(10).optional(),
          note: z.string().optional(),
          loggedAt: z.number().optional(),
        }),
      ),
    }),
  ),
});

const backupSchema = z.object({
  app: z.literal('gym-tracker'),
  version: z.literal(1),
  exportedAt: z.string(),
  settings: settingsSchema,
  profile: profileSchema.nullable(),
  weights: z.array(weightSchema),
  exercises: z.array(exerciseSchema),
  splits: z.array(splitSchema),
  workouts: z.array(workoutSchema),
});

export type ParseResult = { ok: true; data: BackupData } | { ok: false; error: string };

/** Validates untrusted JSON text as a backup file. Never throws. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  const result = backupSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue ? issue.path.join('.') : '';
    return { ok: false, error: `Not a valid Gym Tracker backup${where ? ` (problem at "${where}")` : ''}.` };
  }
  return { ok: true, data: result.data as BackupData };
}

function csvCell(value: string | number | undefined): string {
  if (value === undefined) return '';
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | undefined)[][]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

const round = (n: number) => roundTo(n, 2);

export function weightsToCsv(weights: WeightEntry[]): string {
  return toCsv([
    ['date', 'weight_kg', 'weight_lb', 'note'],
    ...weights.map((w) => [w.date, round(w.weightKg), round(kgToLb(w.weightKg)), w.note]),
  ]);
}

/** One row per logged set. */
export function workoutsToCsv(workouts: Workout[], exercises: Exercise[]): string {
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const rows: (string | number | undefined)[][] = [
    ['workout_date', 'workout_name', 'exercise', 'set', 'weight_kg', 'weight_lb', 'reps', 'rpe', 'note'],
  ];
  for (const w of workouts) {
    if (w.status !== 'completed') continue;
    const date = new Date(w.startedAt).toISOString();
    for (const ex of w.exercises) {
      ex.sets.forEach((s, i) => {
        rows.push([
          date,
          w.name,
          names.get(ex.exerciseId) ?? ex.exerciseId,
          i + 1,
          round(s.weightKg),
          round(kgToLb(s.weightKg)),
          s.reps,
          s.rpe,
          s.note,
        ]);
      });
    }
  }
  return toCsv(rows);
}
