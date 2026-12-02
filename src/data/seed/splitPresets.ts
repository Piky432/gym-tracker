import type { Split, SplitDay, TemplateExercise } from '../types';
import { SEED_EXERCISES } from './exercises';

export type SplitPreset = 'ppl' | 'upperLower' | 'bro' | 'fullBody' | 'custom';

export const SPLIT_PRESETS: { value: SplitPreset; label: string; description: string }[] = [
  { value: 'ppl', label: 'Push / Pull / Legs', description: '6 training days + 1 rest, A/B variations' },
  { value: 'upperLower', label: 'Upper / Lower', description: '4 training days with rest days' },
  { value: 'bro', label: 'Bro split', description: 'One muscle group per day, 5 days' },
  { value: 'fullBody', label: 'Full body', description: '3 days per week' },
  { value: 'custom', label: 'Custom', description: 'Start from scratch' },
];

const seedId = (name: string): string => {
  const e = SEED_EXERCISES.find((x) => x.name === name);
  if (!e) throw new Error(`Unknown seed exercise: ${name}`);
  return e.id;
};

type Row = [name: string, sets: number, repMin: number, repMax: number];
type DayDef = [name: string, rows: Row[]] | 'rest';

const DEFS: Record<Exclude<SplitPreset, 'custom'>, DayDef[]> = {
  ppl: [
    ['Push A', [['Barbell Bench Press', 3, 6, 10], ['Overhead Press', 3, 6, 10], ['Incline Dumbbell Press', 3, 8, 12], ['Lateral Raise', 3, 12, 15], ['Triceps Pushdown', 3, 10, 15]]],
    ['Pull A', [['Deadlift', 3, 3, 6], ['Pull-Up', 3, 6, 10], ['Barbell Row', 3, 6, 10], ['Face Pull', 3, 12, 15], ['Barbell Curl', 3, 8, 12]]],
    ['Legs A', [['Back Squat', 3, 5, 8], ['Romanian Deadlift', 3, 8, 12], ['Leg Press', 3, 10, 15], ['Lying Leg Curl', 3, 10, 15], ['Standing Calf Raise', 3, 10, 15]]],
    ['Push B', [['Incline Barbell Bench Press', 3, 6, 10], ['Seated Dumbbell Shoulder Press', 3, 8, 12], ['Cable Fly', 3, 10, 15], ['Cable Lateral Raise', 3, 12, 15], ['Overhead Triceps Extension', 3, 10, 15]]],
    ['Pull B', [['Lat Pulldown', 3, 8, 12], ['Seated Cable Row', 3, 8, 12], ['Dumbbell Row', 3, 8, 12], ['Rear Delt Fly', 3, 12, 15], ['Hammer Curl', 3, 10, 12]]],
    ['Legs B', [['Front Squat', 3, 6, 10], ['Hip Thrust', 3, 8, 12], ['Bulgarian Split Squat', 3, 8, 12], ['Seated Leg Curl', 3, 10, 15], ['Seated Calf Raise', 3, 12, 15]]],
    'rest',
  ],
  upperLower: [
    ['Upper A', [['Barbell Bench Press', 3, 5, 8], ['Barbell Row', 3, 6, 10], ['Overhead Press', 3, 6, 10], ['Lat Pulldown', 3, 8, 12], ['Barbell Curl', 2, 8, 12], ['Triceps Pushdown', 2, 10, 15]]],
    ['Lower A', [['Back Squat', 3, 5, 8], ['Romanian Deadlift', 3, 8, 10], ['Leg Extension', 3, 10, 15], ['Lying Leg Curl', 3, 10, 15], ['Standing Calf Raise', 3, 10, 15]]],
    'rest',
    ['Upper B', [['Incline Dumbbell Press', 3, 8, 12], ['Pull-Up', 3, 6, 10], ['Seated Dumbbell Shoulder Press', 3, 8, 12], ['Seated Cable Row', 3, 8, 12], ['Hammer Curl', 2, 10, 12], ['Skull Crusher', 2, 8, 12]]],
    ['Lower B', [['Deadlift', 3, 3, 5], ['Leg Press', 3, 10, 15], ['Bulgarian Split Squat', 3, 8, 12], ['Seated Leg Curl', 3, 10, 15], ['Seated Calf Raise', 3, 12, 15]]],
    'rest',
    'rest',
  ],
  bro: [
    ['Chest', [['Barbell Bench Press', 4, 6, 10], ['Incline Dumbbell Press', 3, 8, 12], ['Machine Chest Press', 3, 10, 12], ['Cable Fly', 3, 12, 15]]],
    ['Back', [['Deadlift', 3, 3, 6], ['Pull-Up', 3, 6, 10], ['Barbell Row', 3, 8, 10], ['Lat Pulldown', 3, 10, 12]]],
    ['Shoulders', [['Overhead Press', 4, 6, 10], ['Lateral Raise', 4, 12, 15], ['Rear Delt Fly', 3, 12, 15], ['Face Pull', 3, 12, 15]]],
    ['Legs', [['Back Squat', 4, 6, 10], ['Romanian Deadlift', 3, 8, 12], ['Leg Press', 3, 10, 15], ['Lying Leg Curl', 3, 10, 15], ['Standing Calf Raise', 4, 10, 15]]],
    ['Arms', [['Barbell Curl', 3, 8, 12], ['Close-Grip Bench Press', 3, 6, 10], ['Hammer Curl', 3, 10, 12], ['Triceps Pushdown', 3, 10, 15], ['Preacher Curl', 3, 10, 12]]],
    'rest',
    'rest',
  ],
  fullBody: [
    ['Full Body A', [['Back Squat', 3, 5, 8], ['Barbell Bench Press', 3, 5, 8], ['Barbell Row', 3, 6, 10], ['Lateral Raise', 2, 12, 15]]],
    'rest',
    ['Full Body B', [['Deadlift', 3, 3, 5], ['Overhead Press', 3, 6, 10], ['Pull-Up', 3, 6, 10], ['Hanging Leg Raise', 2, 10, 15]]],
    'rest',
    ['Full Body C', [['Front Squat', 3, 6, 10], ['Incline Dumbbell Press', 3, 8, 12], ['Seated Cable Row', 3, 8, 12], ['Barbell Curl', 2, 8, 12]]],
    'rest',
    'rest',
  ],
};

export function createSplitFromPreset(
  preset: SplitPreset,
  now: number,
  id: () => string = () => crypto.randomUUID(),
): Split {
  const label = SPLIT_PRESETS.find((p) => p.value === preset)?.label ?? 'My split';
  const days: SplitDay[] =
    preset === 'custom'
      ? [{ id: id(), name: 'Day 1', isRest: false, exercises: [] }]
      : DEFS[preset].map((d) =>
          d === 'rest'
            ? { id: id(), name: 'Rest', isRest: true, exercises: [] }
            : {
                id: id(),
                name: d[0],
                isRest: false,
                exercises: d[1].map(
                  ([name, sets, repMin, repMax]): TemplateExercise => ({
                    id: id(),
                    exerciseId: seedId(name),
                    targetSets: sets,
                    repMin,
                    repMax,
                  }),
                ),
              },
        );
  return { id: id(), name: preset === 'custom' ? 'My split' : label, isActive: false, days, createdAt: now, updatedAt: now };
}
