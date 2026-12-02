import { useMemo } from 'react';
import type { Split, Workout } from '@/data/types';
import { toISODate, todayISO } from '@/lib/dates';
import { suggestNextDay, type RotationSuggestion } from '@/lib/splitRotation';

/** Next-day suggestion for the active split based on completed workout history. */
export function useRotation(
  splits: readonly Split[] | undefined,
  completed: readonly Workout[] | undefined,
): { split: Split | null; suggestion: RotationSuggestion | null } {
  return useMemo(() => {
    const split = splits?.find((s) => s.isActive) ?? null;
    if (!split || !completed) return { split, suggestion: null };
    // `completed` is newest first.
    const last = completed.find((w) => w.splitId === split.id && w.splitDayId);
    const suggestion = suggestNextDay(
      split,
      last ? { splitDayId: last.splitDayId, date: toISODate(new Date(last.startedAt)) } : null,
      todayISO(),
    );
    return { split, suggestion };
  }, [splits, completed]);
}
