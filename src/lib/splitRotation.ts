/**
 * Order-based split rotation. The next day is the one after your last completed
 * day from this split. Rest days are slots in the rotation; each calendar day
 * that passes without training "uses up" one upcoming rest day.
 *
 * Example (Push, Pull, Legs, Rest): Legs yesterday → today is the Rest slot.
 * If today also passes without training, tomorrow's suggestion moves on to Push.
 */
import { differenceInCalendarDays } from 'date-fns';
import type { ISODate, Split, SplitDay } from '@/data/types';
import { fromISODate } from './dates';

export interface RotationSuggestion {
  /** The next training day to suggest (never a rest day), or null if the split has no training days. */
  next: SplitDay | null;
  /** True when today falls on a rest slot in the rotation. */
  restToday: boolean;
  /** True when a workout from this split was already completed today. */
  trainedToday: boolean;
}

export function suggestNextDay(
  split: Pick<Split, 'days'>,
  last: { splitDayId: string | undefined; date: ISODate } | null,
  today: ISODate,
): RotationSuggestion {
  const days = split.days;
  const n = days.length;
  const firstTraining = (from: number): SplitDay | null => {
    for (let k = 0; k < n; k++) {
      const d = days[(from + k) % n]!;
      if (!d.isRest) return d;
    }
    return null;
  };
  if (n === 0) return { next: null, restToday: false, trainedToday: false };

  const lastIdx = last ? days.findIndex((d) => d.id === last.splitDayId) : -1;
  if (!last || lastIdx === -1) {
    return { next: firstTraining(0), restToday: false, trainedToday: false };
  }

  const elapsed = differenceInCalendarDays(fromISODate(today), fromISODate(last.date));
  const trainedToday = elapsed <= 0;
  let idx = (lastIdx + 1) % n;

  if (!trainedToday) {
    // Each full idle day between the last workout and today consumes one rest slot.
    let idleDays = elapsed - 1;
    while (idleDays > 0 && days[idx]!.isRest) {
      idx = (idx + 1) % n;
      idleDays--;
    }
  }

  const restToday = !trainedToday && days[idx]!.isRest;
  return { next: firstTraining(idx), restToday, trainedToday };
}
