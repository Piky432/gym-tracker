import { useEffect, useState } from 'react';
import type { Live } from '@/data/repositories';

export interface LiveState<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
}

/**
 * Subscribes to a repository `Live<T>` and re-renders on every change.
 * `factory` is re-invoked whenever `deps` change.
 */
export function useLive<T>(factory: () => Live<T>, deps: readonly unknown[]): LiveState<T> {
  const [state, setState] = useState<LiveState<T>>({ data: undefined, error: undefined, loading: true });

  useEffect(() => {
    const unsubscribe = factory().subscribe(
      (data) => setState({ data, error: undefined, loading: false }),
      (error) => {
        console.error(error);
        setState((s) => ({ ...s, error, loading: false }));
      },
    );
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
