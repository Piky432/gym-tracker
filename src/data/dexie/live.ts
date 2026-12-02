import { liveQuery } from 'dexie';
import type { Live } from '../repositories';

/** Adapts a Dexie liveQuery into the backend-agnostic `Live<T>` interface. */
export function live<T>(query: () => Promise<T>): Live<T> {
  return {
    subscribe(onValue, onError) {
      const sub = liveQuery(query).subscribe({ next: onValue, error: onError });
      return () => sub.unsubscribe();
    },
  };
}
