/**
 * Composition root for storage. To move to a backend, implement `Repositories`
 * (see ./repositories.ts) and swap the factory below.
 */
import { createDexieRepositories } from './dexie/repositories';
import type { Repositories } from './repositories';

export const repos: Repositories = createDexieRepositories();
export type * from './repositories';
