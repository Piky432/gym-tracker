import { useMemo } from 'react';
import type { Exercise } from '@/data/types';
import { useExercises } from './data';

/** Exercise lookup by id. */
export function useExerciseMap(): Map<string, Exercise> {
  const { data } = useExercises();
  return useMemo(() => new Map((data ?? []).map((e) => [e.id, e])), [data]);
}
