import { useMemo, type ReactNode } from 'react';
import type { Workout } from '@/data/types';
import { useCompletedWorkouts } from '@/hooks/data';
import { useSettings } from '@/hooks/settingsContext';
import { detectPrSets } from '@/lib/workoutStats';
import { useRestTimer } from './RestTimer';

/** Rest timer and live PR detection for the active session. */
export function useSessionExtras(w: Workout): {
  onSetLogged: () => void;
  prSetIds: ReadonlySet<string>;
  overlay: ReactNode;
} {
  const { restTimerSec, restTimerAuto } = useSettings();
  const { data: completed } = useCompletedWorkouts();
  const timer = useRestTimer(restTimerSec);

  const prSetIds = useMemo(() => new Set(detectPrSets(w, completed ?? []).keys()), [w, completed]);

  return {
    onSetLogged: () => {
      if (restTimerAuto) timer.start(restTimerSec);
    },
    prSetIds,
    overlay: (
      <>
        {timer.view}
        {/* Spacer so the floating timer never covers the last card. */}
        <div className="h-20" aria-hidden />
      </>
    ),
  };
}
