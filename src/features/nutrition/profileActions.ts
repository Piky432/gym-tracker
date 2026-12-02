import { repos } from '@/data';
import type { Profile } from '@/data/types';

/** Patches the saved profile without clobbering fields edited elsewhere (e.g. macro sliders). */
export async function patchProfile(patch: Partial<Omit<Profile, 'id'>>): Promise<void> {
  const current = await repos.profile.get();
  if (!current) return;
  await repos.profile.save({ ...current, ...patch });
}
