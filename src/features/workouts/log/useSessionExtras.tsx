import type { ReactNode } from 'react';
import type { Workout } from '@/data/types';

/** Rest timer and PR detection for the active session (implemented in Phase 5). */
export function useSessionExtras(_w: Workout): {
  onSetLogged?: () => void;
  prSetIds?: ReadonlySet<string>;
  overlay: ReactNode;
} {
  return { overlay: null };
}
