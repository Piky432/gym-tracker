import { describe, expect, it } from 'vitest';
import { addDaysISO, fromISODate, isISODate, toISODate, todayISO, weekStartISO } from './dates';

describe('dates', () => {
  it('round-trips ISO dates in local time', () => {
    const d = fromISODate('2026-03-08');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(8);
    expect(d.getHours()).toBe(0);
    expect(toISODate(d)).toBe('2026-03-08');
  });

  it('uses the local calendar day for "today", even late at night', () => {
    expect(todayISO(new Date(2026, 11, 1, 23, 59))).toBe('2026-12-01');
    expect(todayISO(new Date(2026, 11, 2, 0, 1))).toBe('2026-12-02');
  });

  it('validates ISO date strings', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('2026-2-3')).toBe(false);
  });

  it('finds the week start for Monday and Sunday weeks', () => {
    // 2026-12-02 is a Wednesday
    expect(weekStartISO('2026-12-02', 1)).toBe('2026-11-30');
    expect(weekStartISO('2026-12-02', 0)).toBe('2026-11-29');
    // A Monday is its own week start for Monday weeks
    expect(weekStartISO('2026-11-30', 1)).toBe('2026-11-30');
    // Sunday belongs to the previous Monday-week
    expect(weekStartISO('2026-12-06', 1)).toBe('2026-11-30');
  });

  it('adds days across month/year boundaries', () => {
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28');
  });
});
