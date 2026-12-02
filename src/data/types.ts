/**
 * Domain models. Everything is stored in metric (kg, cm); conversion happens only for display.
 * IDs are UUID strings so records can later be synced to a backend without remapping.
 */

export type UnitSystem = 'imperial' | 'metric';
/** 0 = Sunday … 6 = Saturday (matches date-fns `weekStartsOn`). */
export type WeekStartDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Settings {
  id: 'app';
  units: UnitSystem;
  weekStartsOn: WeekStartDay;
  restTimerSec: number;
  restTimerAuto: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  units: 'imperial',
  weekStartsOn: 1,
  restTimerSec: 120,
  restTimerAuto: true,
};

export type Sex = 'male' | 'female';
export type ActivityLevel = 1.2 | 1.375 | 1.55 | 1.725 | 1.9;
export type Goal = 'cut' | 'maintain' | 'bulk';
export type CutRate = 'mild' | 'moderate' | 'aggressive';
export type BulkRate = 'lean' | 'standard';

export interface Profile {
  id: 'me';
  sex: Sex;
  age: number;
  heightCm: number;
  /** Manually entered weight; ignored when `useTrackerWeight` is true and tracker data exists. */
  weightKg: number;
  useTrackerWeight: boolean;
  activity: ActivityLevel;
  goal: Goal;
  cutRate: CutRate;
  bulkRate: BulkRate;
  bodyFatPct?: number;
  /** Which BMR formula to use; Katch-McArdle needs body fat %. Defaults to Mifflin-St Jeor. */
  bmrFormula?: 'mifflin' | 'katch';
  /** Optional overrides; when absent the goal-based defaults apply. */
  proteinGPerLb?: number;
  fatPct?: number;
}

/** Local calendar date, `yyyy-MM-dd`. */
export type ISODate = string;

export interface WeightEntry {
  id: string;
  date: ISODate;
  weightKg: number;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Core'
  | 'Full Body';

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Core',
  'Full Body',
];

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  isCustom: boolean;
}

export interface TemplateExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  repMin: number;
  repMax: number;
}

export interface SplitDay {
  id: string;
  name: string;
  isRest: boolean;
  /** Array order is display order. */
  exercises: TemplateExercise[];
}

export interface Split {
  id: string;
  name: string;
  isActive: boolean;
  /** Array order is rotation order. */
  days: SplitDay[];
  createdAt: number;
  updatedAt: number;
}

export interface SetEntry {
  id: string;
  weightKg: number;
  reps: number;
  rpe?: number;
  note?: string;
  /** Set when the user ticks the set as done; undefined = planned/not done yet. */
  loggedAt?: number;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
  note?: string;
  /** Copied from the split template when the session was started, for display. */
  target?: { sets: number; repMin: number; repMax: number };
}

export type WorkoutStatus = 'draft' | 'completed';

export interface Workout {
  id: string;
  status: WorkoutStatus;
  name: string;
  splitId?: string;
  splitDayId?: string;
  startedAt: number;
  endedAt?: number;
  exercises: WorkoutExercise[];
  updatedAt: number;
}

/** Shape of a full backup file. */
export interface BackupData {
  app: 'gym-tracker';
  version: 1;
  exportedAt: string;
  settings: Settings;
  profile: Profile | null;
  weights: WeightEntry[];
  exercises: Exercise[];
  splits: Split[];
  workouts: Workout[];
}
