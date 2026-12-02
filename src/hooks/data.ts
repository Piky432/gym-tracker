/** Convenience hooks that subscribe to repository data. */
import { repos } from '@/data';
import { useLive } from './useLive';

export const useWeights = () => useLive(() => repos.weights.watchAll(), []);
export const useProfile = () => useLive(() => repos.profile.watch(), []);
export const useExercises = () => useLive(() => repos.exercises.watchAll(), []);
export const useSplits = () => useLive(() => repos.splits.watchAll(), []);
export const useCompletedWorkouts = () => useLive(() => repos.workouts.watchCompleted(), []);
export const useDraftWorkout = () => useLive(() => repos.workouts.watchDraft(), []);
