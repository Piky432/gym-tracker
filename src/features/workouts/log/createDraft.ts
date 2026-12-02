import { repos } from '@/data';
import type { Split, SplitDay, Workout } from '@/data/types';
import { exercisesFromDay } from '@/lib/workoutSession';

/** Creates and saves a draft workout from a split day (or a blank one). */
export async function startWorkout(from?: { split: Split; day: SplitDay }): Promise<Workout> {
  const completed = await repos.workouts.listCompleted();
  const now = Date.now();
  const w: Workout = {
    id: crypto.randomUUID(),
    status: 'draft',
    name: from?.day.name ?? 'Workout',
    splitId: from?.split.id,
    splitDayId: from?.day.id,
    startedAt: now,
    updatedAt: now,
    exercises: from ? exercisesFromDay(from.day, completed) : [],
  };
  await repos.workouts.save(w);
  return w;
}
