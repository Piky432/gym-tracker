import { describe, expect, it } from 'vitest';
import {
  filterByRange,
  latestSevenDayAverage,
  movingAverage,
  recentAverage,
  trendTone,
  weeklyAverages,
  weeklyRateKg,
  type DatedWeight,
} from './weightStats';
import { addDaysISO } from './dates';

const e = (date: string, weightKg: number): DatedWeight => ({ date, weightKg });

describe('weeklyAverages', () => {
  // 2026-11-23 and 2026-11-30 are Mondays.
  it('averages only logged days and reports days logged', () => {
    const weeks = weeklyAverages(
      [e('2026-11-23', 80), e('2026-11-25', 81), e('2026-11-29', 82)],
      1,
      '2026-12-10',
    );
    expect(weeks).toHaveLength(1);
    expect(weeks[0]).toMatchObject({
      weekStart: '2026-11-23',
      weekEnd: '2026-11-29',
      avgKg: 81,
      minKg: 80,
      maxKg: 82,
      daysLogged: 3,
      changeKg: null,
      inProgress: false,
    });
  });

  it('computes change from the previous week and marks the current week in progress', () => {
    const weeks = weeklyAverages(
      [e('2026-11-24', 80), e('2026-11-26', 80), e('2026-12-01', 79), e('2026-12-02', 79.5)],
      1,
      '2026-12-02',
    );
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-11-23', '2026-11-30']);
    expect(weeks[1]!.changeKg).toBeCloseTo(-0.75, 10);
    expect(weeks[1]!.inProgress).toBe(true);
    expect(weeks[0]!.inProgress).toBe(false);
  });

  it('respects a Sunday week start', () => {
    // Sunday 2026-11-29 starts a new week when weeks start on Sunday.
    const weeks = weeklyAverages([e('2026-11-28', 80), e('2026-11-29', 82)], 0, '2026-12-10');
    expect(weeks.map((w) => [w.weekStart, w.daysLogged])).toEqual([
      ['2026-11-22', 1],
      ['2026-11-29', 1],
    ]);
  });

  it('skips empty weeks and compares to the last week that has data', () => {
    const weeks = weeklyAverages([e('2026-11-02', 80), e('2026-11-23', 78)], 1, '2026-12-10');
    expect(weeks).toHaveLength(2);
    expect(weeks[1]!.changeKg).toBe(-2);
  });

  it('handles unsorted input and empty input', () => {
    expect(weeklyAverages([], 1, '2026-12-01')).toEqual([]);
    const weeks = weeklyAverages([e('2026-12-01', 2), e('2026-11-24', 1)], 1, '2026-12-01');
    expect(weeks.map((w) => w.avgKg)).toEqual([1, 2]);
  });
});

describe('movingAverage', () => {
  it('averages over a 7-day calendar window, skipping missing days', () => {
    const ma = movingAverage([e('2026-12-01', 80), e('2026-12-03', 82), e('2026-12-07', 84), e('2026-12-08', 90)]);
    expect(ma.map((m) => m.avgKg)).toEqual([80, 81, 82, (82 + 84 + 90) / 3]);
  });

  it('drops entries that fall out of the window', () => {
    const ma = movingAverage([e('2026-12-01', 100), e('2026-12-10', 80)]);
    expect(ma[1]!.avgKg).toBe(80);
  });

  it('handles empty input', () => {
    expect(movingAverage([])).toEqual([]);
  });
});

describe('recentAverage', () => {
  it('uses the last 7 days inclusive', () => {
    const entries = [e('2026-11-24', 100), e('2026-11-25', 80), e('2026-12-01', 82)];
    expect(recentAverage(entries, '2026-12-01')).toBe(81);
    expect(recentAverage(entries, '2026-12-20')).toBeNull();
  });
});

describe('weeklyRateKg', () => {
  it('recovers a linear trend', () => {
    const today = '2026-12-28';
    const entries = Array.from({ length: 28 }, (_, i) => e(addDaysISO(today, -27 + i), 90 - (0.5 / 7) * i));
    expect(weeklyRateKg(entries, today)).toBeCloseTo(-0.5, 6);
  });

  it('works with missing days', () => {
    const today = '2026-12-28';
    const entries = [0, 3, 9, 15, 27].map((i) => e(addDaysISO(today, -27 + i), 80 + (1 / 7) * i));
    expect(weeklyRateKg(entries, today)).toBeCloseTo(1, 6);
  });

  it('returns null without enough data', () => {
    expect(weeklyRateKg([e('2026-12-01', 80), e('2026-12-02', 79)], '2026-12-02')).toBeNull();
    expect(weeklyRateKg([e('2026-12-01', 80), e('2026-12-02', 79), e('2026-12-03', 79)], '2026-12-03')).toBeNull();
  });
});

describe('filterByRange', () => {
  const entries = [e('2025-11-01', 1), e('2026-06-15', 2), e('2026-11-15', 3)];
  it('filters by month/year ranges', () => {
    expect(filterByRange(entries, '1m', '2026-12-01').map((x) => x.weightKg)).toEqual([3]);
    expect(filterByRange(entries, '6m', '2026-12-01').map((x) => x.weightKg)).toEqual([2, 3]);
    expect(filterByRange(entries, '1y', '2026-12-01').map((x) => x.weightKg)).toEqual([2, 3]);
    expect(filterByRange(entries, 'all', '2026-12-01')).toHaveLength(3);
  });
});

describe('trendTone', () => {
  it('is goal aware', () => {
    expect(trendTone(-0.5, 'cut')).toBe('good');
    expect(trendTone(0.5, 'cut')).toBe('bad');
    expect(trendTone(0.5, 'bulk')).toBe('good');
    expect(trendTone(-0.5, 'bulk')).toBe('bad');
    expect(trendTone(0.5, 'maintain')).toBe('neutral');
    expect(trendTone(0.5, undefined)).toBe('neutral');
    expect(trendTone(0.01, 'cut')).toBe('neutral');
  });
});

describe('latestSevenDayAverage', () => {
  it('averages the 7 days ending at the latest entry, even if that was a while ago', () => {
    expect(latestSevenDayAverage([])).toBeNull();
    expect(latestSevenDayAverage([e('2026-10-01', 90), e('2026-11-01', 80), e('2026-11-04', 82)])).toEqual({
      date: '2026-11-04',
      avgKg: 81,
    });
  });
});
