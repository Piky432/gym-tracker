/** Pure statistics over daily weigh-ins. All weights in kg; dates are local `yyyy-MM-dd`. */
import { differenceInCalendarDays, subMonths, subYears } from 'date-fns';
import type { ISODate, WeekStartDay } from '@/data/types';
import { addDaysISO, fromISODate, toISODate, weekStartISO } from './dates';

export interface DatedWeight {
  date: ISODate;
  weightKg: number;
}

export interface WeekSummary {
  weekStart: ISODate;
  weekEnd: ISODate;
  avgKg: number;
  minKg: number;
  maxKg: number;
  daysLogged: number;
  /** Change from the previous logged week's average; null for the first week. */
  changeKg: number | null;
  /** True if `today` falls inside this week. */
  inProgress: boolean;
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

const sortByDate = <T extends DatedWeight>(entries: readonly T[]): T[] =>
  [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

/**
 * Groups entries into calendar weeks and summarises each.
 * Only logged days count toward the average; weeks with no entries are omitted.
 * Returned oldest → newest.
 */
export function weeklyAverages(
  entries: readonly DatedWeight[],
  weekStartsOn: WeekStartDay,
  today: ISODate,
): WeekSummary[] {
  const groups = new Map<ISODate, number[]>();
  for (const e of sortByDate(entries)) {
    const key = weekStartISO(e.date, weekStartsOn);
    const g = groups.get(key);
    if (g) g.push(e.weightKg);
    else groups.set(key, [e.weightKg]);
  }

  const currentWeek = weekStartISO(today, weekStartsOn);
  const result: WeekSummary[] = [];
  let prevAvg: number | null = null;
  for (const [weekStart, ws] of [...groups.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const avgKg = mean(ws);
    result.push({
      weekStart,
      weekEnd: addDaysISO(weekStart, 6),
      avgKg,
      minKg: Math.min(...ws),
      maxKg: Math.max(...ws),
      daysLogged: ws.length,
      changeKg: prevAvg === null ? null : avgKg - prevAvg,
      inProgress: weekStart === currentWeek,
    });
    prevAvg = avgKg;
  }
  return result;
}

/**
 * Trailing time-based moving average: for each entry, the mean of all entries
 * in the `windowDays` calendar days ending on that date (missing days are skipped, not zero-filled).
 */
export function movingAverage(
  entries: readonly DatedWeight[],
  windowDays = 7,
): { date: ISODate; avgKg: number }[] {
  const sorted = sortByDate(entries);
  const out: { date: ISODate; avgKg: number }[] = [];
  let start = 0;
  let sum = 0;
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i]!;
    sum += cur.weightKg;
    const windowStart = addDaysISO(cur.date, -(windowDays - 1));
    while (sorted[start]!.date < windowStart) {
      sum -= sorted[start]!.weightKg;
      start++;
    }
    out.push({ date: cur.date, avgKg: sum / (i - start + 1) });
  }
  return out;
}

/** Mean of entries in the 7 days ending `today` (inclusive). Null if none. */
export function recentAverage(entries: readonly DatedWeight[], today: ISODate, days = 7): number | null {
  const from = addDaysISO(today, -(days - 1));
  const xs = entries.filter((e) => e.date >= from && e.date <= today).map((e) => e.weightKg);
  return xs.length ? mean(xs) : null;
}

/**
 * Trend in kg per week over the last `days` days, using a least-squares fit through
 * the daily weigh-ins (robust to missing days and single noisy readings).
 * Returns null with fewer than 3 entries or less than 7 days of span.
 */
export function weeklyRateKg(entries: readonly DatedWeight[], today: ISODate, days = 28): number | null {
  const from = addDaysISO(today, -(days - 1));
  const pts = entries
    .filter((e) => e.date >= from && e.date <= today)
    .map((e) => ({ x: differenceInCalendarDays(fromISODate(e.date), fromISODate(from)), y: e.weightKg }));
  if (pts.length < 3) return null;
  const xs = pts.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) < 7) return null;
  const mx = mean(xs);
  const my = mean(pts.map((p) => p.y));
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  return den === 0 ? null : (num / den) * 7;
}

export type TimeRange = '1m' | '3m' | '6m' | '1y' | 'all';

/** Earliest date included for a range (null = no lower bound). */
export function rangeStart(range: TimeRange, today: ISODate): ISODate | null {
  const t = fromISODate(today);
  switch (range) {
    case '1m':
      return toISODate(subMonths(t, 1));
    case '3m':
      return toISODate(subMonths(t, 3));
    case '6m':
      return toISODate(subMonths(t, 6));
    case '1y':
      return toISODate(subYears(t, 1));
    case 'all':
      return null;
  }
}

export function filterByRange<T extends DatedWeight>(entries: readonly T[], range: TimeRange, today: ISODate): T[] {
  const from = rangeStart(range, today);
  return from === null ? [...entries] : entries.filter((e) => e.date >= from);
}

export type TrendTone = 'good' | 'bad' | 'neutral';

/** Colours a weight change by whether it moves toward the goal. Tiny changes are neutral. */
export function trendTone(changeKg: number, goal: 'cut' | 'maintain' | 'bulk' | undefined): TrendTone {
  if (Math.abs(changeKg) < 0.05 || goal === undefined || goal === 'maintain') return 'neutral';
  const wantDown = goal === 'cut';
  return changeKg < 0 === wantDown ? 'good' : 'bad';
}

/** The 7-day moving average ending at the most recent weigh-in (null if no entries). */
export function latestSevenDayAverage(entries: readonly DatedWeight[]): { date: ISODate; avgKg: number } | null {
  const ma = movingAverage(entries, 7);
  return ma.at(-1) ?? null;
}
