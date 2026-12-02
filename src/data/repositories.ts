/**
 * Repository interfaces: the only way the UI talks to storage.
 * The Dexie implementation lives in ./dexie; a remote backend (e.g. Supabase) can
 * implement these same interfaces without touching any UI code.
 */
import type {
  BackupData,
  Exercise,
  ISODate,
  Profile,
  Settings,
  Split,
  WeightEntry,
  Workout,
} from './types';

/** A minimal observable: call `subscribe` to receive the current value and every change. */
export interface Live<T> {
  subscribe(onValue: (value: T) => void, onError?: (error: unknown) => void): () => void;
}

export interface SettingsRepo {
  get(): Promise<Settings>;
  watch(): Live<Settings>;
  update(patch: Partial<Omit<Settings, 'id'>>): Promise<void>;
}

export interface ProfileRepo {
  get(): Promise<Profile | null>;
  watch(): Live<Profile | null>;
  save(profile: Profile): Promise<void>;
}

export interface WeightRepo {
  /** All entries sorted by date ascending. */
  watchAll(): Live<WeightEntry[]>;
  list(): Promise<WeightEntry[]>;
  getByDate(date: ISODate): Promise<WeightEntry | undefined>;
  /** Creates or overwrites the entry for that date (one entry per day). */
  upsert(input: { date: ISODate; weightKg: number; note?: string }): Promise<WeightEntry>;
  update(id: string, patch: Partial<Pick<WeightEntry, 'date' | 'weightKg' | 'note'>>): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface ExerciseRepo {
  watchAll(): Live<Exercise[]>;
  list(): Promise<Exercise[]>;
  add(input: Omit<Exercise, 'id'>): Promise<Exercise>;
  update(id: string, patch: Partial<Omit<Exercise, 'id'>>): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface SplitRepo {
  watchAll(): Live<Split[]>;
  get(id: string): Promise<Split | undefined>;
  save(split: Split): Promise<void>;
  delete(id: string): Promise<void>;
  /** Marks one split active and all others inactive. */
  setActive(id: string): Promise<void>;
}

export interface WorkoutRepo {
  /** Completed workouts, newest first. */
  watchCompleted(): Live<Workout[]>;
  listCompleted(): Promise<Workout[]>;
  watchDraft(): Live<Workout | null>;
  getDraft(): Promise<Workout | null>;
  get(id: string): Promise<Workout | undefined>;
  save(workout: Workout): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface BackupRepo {
  exportAll(): Promise<BackupData>;
  /** Replaces all data with the backup contents (atomic). */
  importAll(data: BackupData): Promise<void>;
  /** Wipes all data and re-seeds defaults. */
  resetAll(): Promise<void>;
}

export interface Repositories {
  settings: SettingsRepo;
  profile: ProfileRepo;
  weights: WeightRepo;
  exercises: ExerciseRepo;
  splits: SplitRepo;
  workouts: WorkoutRepo;
  backup: BackupRepo;
}
