import type { Repositories } from '../repositories';
import {
  DEFAULT_SETTINGS,
  type BackupData,
  type Settings,
  type WeightEntry,
} from '../types';
import { SEED_EXERCISES } from '../seed/exercises';
import { GymDB } from './db';
import { live } from './live';

const uid = (): string => crypto.randomUUID();

export function createDexieRepositories(db: GymDB = new GymDB()): Repositories {
  const getSettings = async (): Promise<Settings> =>
    ({ ...DEFAULT_SETTINGS, ...(await db.settings.get('app')) });

  const sortedWeights = () => db.weights.orderBy('date').toArray();
  const completedWorkouts = async () =>
    (await db.workouts.where('status').equals('completed').toArray()).sort(
      (a, b) => b.startedAt - a.startedAt,
    );
  const draftWorkout = async () =>
    (await db.workouts.where('status').equals('draft').first()) ?? null;

  return {
    settings: {
      get: getSettings,
      watch: () => live(getSettings),
      async update(patch) {
        const current = await getSettings();
        await db.settings.put({ ...current, ...patch, id: 'app' });
      },
    },

    profile: {
      get: async () => (await db.profile.get('me')) ?? null,
      watch: () => live(async () => (await db.profile.get('me')) ?? null),
      async save(profile) {
        await db.profile.put(profile);
      },
    },

    weights: {
      watchAll: () => live(sortedWeights),
      list: sortedWeights,
      getByDate: (date) => db.weights.where('date').equals(date).first(),
      async upsert({ date, weightKg, note }) {
        return db.transaction('rw', db.weights, async () => {
          const existing = await db.weights.where('date').equals(date).first();
          const now = Date.now();
          const entry: WeightEntry = existing
            ? { ...existing, weightKg, note, updatedAt: now }
            : { id: uid(), date, weightKg, note, createdAt: now, updatedAt: now };
          await db.weights.put(entry);
          return entry;
        });
      },
      async update(id, patch) {
        await db.weights.update(id, { ...patch, updatedAt: Date.now() });
      },
      async delete(id) {
        await db.weights.delete(id);
      },
    },

    exercises: {
      watchAll: () => live(() => db.exercises.orderBy('name').toArray()),
      list: () => db.exercises.orderBy('name').toArray(),
      async add(input) {
        const exercise = { ...input, id: uid() };
        await db.exercises.add(exercise);
        return exercise;
      },
      async update(id, patch) {
        await db.exercises.update(id, patch);
      },
      async delete(id) {
        await db.exercises.delete(id);
      },
    },

    splits: {
      watchAll: () =>
        live(async () => (await db.splits.toArray()).sort((a, b) => a.createdAt - b.createdAt)),
      get: (id) => db.splits.get(id),
      async save(split) {
        await db.splits.put({ ...split, updatedAt: Date.now() });
      },
      async delete(id) {
        await db.splits.delete(id);
      },
      async setActive(id) {
        await db.transaction('rw', db.splits, async () => {
          const all = await db.splits.toArray();
          await db.splits.bulkPut(all.map((s) => ({ ...s, isActive: s.id === id })));
        });
      },
    },

    workouts: {
      watchCompleted: () => live(completedWorkouts),
      listCompleted: completedWorkouts,
      watchDraft: () => live(draftWorkout),
      getDraft: draftWorkout,
      get: (id) => db.workouts.get(id),
      async save(workout) {
        await db.workouts.put({ ...workout, updatedAt: Date.now() });
      },
      async delete(id) {
        await db.workouts.delete(id);
      },
    },

    backup: {
      async exportAll(): Promise<BackupData> {
        return {
          app: 'gym-tracker',
          version: 1,
          exportedAt: new Date().toISOString(),
          settings: await getSettings(),
          profile: (await db.profile.get('me')) ?? null,
          weights: await sortedWeights(),
          exercises: await db.exercises.toArray(),
          splits: await db.splits.toArray(),
          workouts: await db.workouts.toArray(),
        };
      },
      async importAll(data) {
        await db.transaction(
          'rw',
          [db.settings, db.profile, db.weights, db.exercises, db.splits, db.workouts],
          async () => {
            await Promise.all(db.tables.map((t) => t.clear()));
            await db.settings.put(data.settings);
            if (data.profile) await db.profile.put(data.profile);
            await db.weights.bulkPut(data.weights);
            await db.exercises.bulkPut(data.exercises);
            await db.splits.bulkPut(data.splits);
            await db.workouts.bulkPut(data.workouts);
          },
        );
      },
      async resetAll() {
        await db.transaction(
          'rw',
          [db.settings, db.profile, db.weights, db.exercises, db.splits, db.workouts],
          async () => {
            await Promise.all(db.tables.map((t) => t.clear()));
            await db.exercises.bulkAdd(SEED_EXERCISES);
          },
        );
      },
    },
  };
}
