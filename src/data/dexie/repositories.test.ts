import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { GymDB } from './db';
import { createDexieRepositories } from './repositories';
import { SEED_EXERCISES } from '../seed/exercises';
import { parseBackup } from '../backup';

let counter = 0;
const dbs: GymDB[] = [];
function setup() {
  const db = new GymDB(`test-${counter++}`);
  dbs.push(db);
  return createDexieRepositories(db);
}
afterEach(async () => {
  await Promise.all(dbs.splice(0).map((d) => d.delete()));
});

describe('Dexie repositories', () => {
  it('seeds the exercise library on first open', async () => {
    const r = setup();
    const list = await r.exercises.list();
    expect(list).toHaveLength(SEED_EXERCISES.length);
    expect(list.length).toBeGreaterThanOrEqual(40);
  });

  it('returns default settings and applies patches', async () => {
    const r = setup();
    expect((await r.settings.get()).units).toBe('imperial');
    await r.settings.update({ units: 'metric', weekStartsOn: 0 });
    const s = await r.settings.get();
    expect(s.units).toBe('metric');
    expect(s.weekStartsOn).toBe(0);
    expect(s.restTimerSec).toBe(120);
  });

  it('keeps one weight entry per day (upsert overwrites)', async () => {
    const r = setup();
    const first = await r.weights.upsert({ date: '2026-12-01', weightKg: 80 });
    const second = await r.weights.upsert({ date: '2026-12-01', weightKg: 79.5, note: 'later' });
    expect(second.id).toBe(first.id);
    const all = await r.weights.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.weightKg).toBe(79.5);
  });

  it('lists weights sorted by date', async () => {
    const r = setup();
    await r.weights.upsert({ date: '2026-12-03', weightKg: 80 });
    await r.weights.upsert({ date: '2026-12-01', weightKg: 81 });
    expect((await r.weights.list()).map((w) => w.date)).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('round-trips a full export → JSON → import', async () => {
    const a = setup();
    await a.settings.update({ units: 'metric' });
    await a.weights.upsert({ date: '2026-12-01', weightKg: 80, note: 'a "quoted", note' });
    const exported = await a.backup.exportAll();

    const parsed = parseBackup(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const b = setup();
    await b.weights.upsert({ date: '2020-01-01', weightKg: 99 });
    await b.backup.importAll(parsed.data);
    expect(await b.weights.list()).toEqual(exported.weights);
    expect((await b.settings.get()).units).toBe('metric');
    expect(await b.exercises.list()).toHaveLength(SEED_EXERCISES.length);
  });

  it('reset wipes data and re-seeds exercises', async () => {
    const r = setup();
    await r.weights.upsert({ date: '2026-12-01', weightKg: 80 });
    await r.exercises.add({ name: 'Custom Lift', muscleGroup: 'Back', isCustom: true });
    await r.settings.update({ units: 'metric' });
    await r.backup.resetAll();
    expect(await r.weights.list()).toHaveLength(0);
    expect(await r.exercises.list()).toHaveLength(SEED_EXERCISES.length);
    expect((await r.settings.get()).units).toBe('imperial');
  });

  it('setActive leaves exactly one active split', async () => {
    const r = setup();
    const base = { days: [], createdAt: 1, updatedAt: 1, isActive: false };
    await r.splits.save({ ...base, id: 's1', name: 'PPL', isActive: true });
    await r.splits.save({ ...base, id: 's2', name: 'UL' });
    await r.splits.setActive('s2');
    const all = await new Promise<{ id: string; isActive: boolean }[]>((resolve) => {
      const unsub = r.splits.watchAll().subscribe((v) => {
        resolve(v);
        unsub();
      });
    });
    expect(all.filter((s) => s.isActive).map((s) => s.id)).toEqual(['s2']);
  });
});
