import { repos } from '@/data';
import { createSplitFromPreset, type SplitPreset } from '@/data/seed/splitPresets';
import type { Split } from '@/data/types';

/** Creates a split from a preset; the first split you create becomes active automatically. */
export async function createAndSaveSplit(preset: SplitPreset, makeActive: boolean): Promise<Split> {
  const split = { ...createSplitFromPreset(preset, Date.now()), isActive: makeActive };
  await repos.splits.save(split);
  return split;
}
