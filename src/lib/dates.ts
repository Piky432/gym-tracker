/** Local-time date helpers. Calendar days are stored as `yyyy-MM-dd` strings in local time. */
import { addDays, format, isValid, parse, startOfWeek } from 'date-fns';
import type { ISODate, WeekStartDay } from '@/data/types';

export const ISO_DATE = 'yyyy-MM-dd';

export const toISODate = (d: Date): ISODate => format(d, ISO_DATE);

/** Parses `yyyy-MM-dd` as local midnight. */
export function fromISODate(s: ISODate): Date {
  return parse(s, ISO_DATE, new Date(2000, 0, 1));
}

export function isISODate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && isValid(fromISODate(s)) && toISODate(fromISODate(s)) === s;
}

export const todayISO = (now: Date = new Date()): ISODate => toISODate(now);

/** First calendar day of the week containing `date`. */
export function weekStartISO(date: ISODate, weekStartsOn: WeekStartDay): ISODate {
  return toISODate(startOfWeek(fromISODate(date), { weekStartsOn }));
}

export function addDaysISO(date: ISODate, days: number): ISODate {
  return toISODate(addDays(fromISODate(date), days));
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
