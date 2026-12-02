import { describe, expect, it } from 'vitest';
import { parseBackup, toCsv, weightsToCsv } from './backup';

describe('parseBackup', () => {
  it('rejects non-JSON', () => {
    expect(parseBackup('nope')).toEqual({ ok: false, error: 'File is not valid JSON.' });
  });

  it('rejects JSON that is not a backup', () => {
    const r = parseBackup(JSON.stringify({ hello: 'world' }));
    expect(r.ok).toBe(false);
  });

  it('rejects a backup with a bad weight entry', () => {
    const r = parseBackup(
      JSON.stringify({
        app: 'gym-tracker',
        version: 1,
        exportedAt: 'x',
        settings: { id: 'app', units: 'metric', weekStartsOn: 1, restTimerSec: 90, restTimerAuto: true },
        profile: null,
        weights: [{ id: 'a', date: 'yesterday', weightKg: 80, createdAt: 1, updatedAt: 1 }],
        exercises: [],
        splits: [],
        workouts: [],
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('weights.0.date');
  });
});

describe('CSV', () => {
  it('escapes commas, quotes and newlines', () => {
    expect(toCsv([['a,b', 'say "hi"', 'x\ny', 3, undefined]])).toBe('"a,b","say ""hi""","x\ny",3,\n');
  });

  it('writes weights with both units', () => {
    const csv = weightsToCsv([{ id: '1', date: '2026-12-01', weightKg: 80, createdAt: 0, updatedAt: 0 }]);
    expect(csv).toBe('date,weight_kg,weight_lb,note\n2026-12-01,80,176.37,\n');
  });
});
