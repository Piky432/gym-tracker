import Dexie, { type EntityTable } from 'dexie';
import type { Exercise, Profile, Settings, Split, WeightEntry, Workout } from '../types';
import { SEED_EXERCISES } from '../seed/exercises';

export class GymDB extends Dexie {
  settings!: EntityTable<Settings, 'id'>;
  profile!: EntityTable<Profile, 'id'>;
  weights!: EntityTable<WeightEntry, 'id'>;
  exercises!: EntityTable<Exercise, 'id'>;
  splits!: EntityTable<Split, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;

  constructor(name = 'gym-tracker') {
    super(name);
    this.version(1).stores({
      settings: 'id',
      profile: 'id',
      weights: 'id, &date',
      exercises: 'id, name, muscleGroup',
      splits: 'id, isActive',
      workouts: 'id, status, startedAt, splitId',
    });
    this.on('populate', (tx) => {
      void tx.table('exercises').bulkAdd(SEED_EXERCISES);
    });
  }
}
