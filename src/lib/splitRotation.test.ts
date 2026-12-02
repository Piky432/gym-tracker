import { describe, expect, it } from 'vitest';
import type { SplitDay } from '@/data/types';
import { suggestNextDay } from './splitRotation';

const day = (id: string, isRest = false): SplitDay => ({ id, name: id, isRest, exercises: [] });
const ppl = { days: [day('push'), day('pull'), day('legs'), day('rest', true)] };

describe('suggestNextDay', () => {
  it('starts at the first training day with no history', () => {
    expect(suggestNextDay(ppl, null, '2026-12-01')).toEqual({ next: ppl.days[0], restToday: false, trainedToday: false });
    const restFirst = { days: [day('r', true), day('a')] };
    expect(suggestNextDay(restFirst, null, '2026-12-01').next?.id).toBe('a');
  });

  it('suggests the day after the last one', () => {
    expect(suggestNextDay(ppl, { splitDayId: 'push', date: '2026-11-30' }, '2026-12-01').next?.id).toBe('pull');
  });

  it('wraps around the end of the split', () => {
    const s = { days: [day('upper'), day('lower')] };
    expect(suggestNextDay(s, { splitDayId: 'lower', date: '2026-11-30' }, '2026-12-01').next?.id).toBe('upper');
  });

  it('marks a rest day when the next slot is rest', () => {
    const r = suggestNextDay(ppl, { splitDayId: 'legs', date: '2026-11-30' }, '2026-12-01');
    expect(r.restToday).toBe(true);
    expect(r.next?.id).toBe('push');
  });

  it('consumes rest slots with idle days', () => {
    // Legs on the 29th, rested on the 30th → the 1st is a training day.
    const r = suggestNextDay(ppl, { splitDayId: 'legs', date: '2026-11-29' }, '2026-12-01');
    expect(r.restToday).toBe(false);
    expect(r.next?.id).toBe('push');
  });

  it('does not skip training days because of missed days', () => {
    const r = suggestNextDay(ppl, { splitDayId: 'push', date: '2026-11-20' }, '2026-12-01');
    expect(r.next?.id).toBe('pull');
    expect(r.restToday).toBe(false);
  });

  it('handles consecutive rest days', () => {
    const s = { days: [day('a'), day('r1', true), day('r2', true), day('b')] };
    expect(suggestNextDay(s, { splitDayId: 'a', date: '2026-11-30' }, '2026-12-01').restToday).toBe(true);
    expect(suggestNextDay(s, { splitDayId: 'a', date: '2026-11-29' }, '2026-12-01').restToday).toBe(true);
    expect(suggestNextDay(s, { splitDayId: 'a', date: '2026-11-28' }, '2026-12-01')).toMatchObject({ restToday: false, next: { id: 'b' } });
  });

  it('flags trained today and suggests the following day', () => {
    const r = suggestNextDay(ppl, { splitDayId: 'push', date: '2026-12-01' }, '2026-12-01');
    expect(r).toMatchObject({ trainedToday: true, restToday: false, next: { id: 'pull' } });
  });

  it('falls back to the first day if the last day was deleted', () => {
    expect(suggestNextDay(ppl, { splitDayId: 'gone', date: '2026-11-30' }, '2026-12-01').next?.id).toBe('push');
  });

  it('returns null for an empty or all-rest split', () => {
    expect(suggestNextDay({ days: [] }, null, '2026-12-01').next).toBeNull();
    expect(suggestNextDay({ days: [day('r', true)] }, null, '2026-12-01').next).toBeNull();
  });
});
