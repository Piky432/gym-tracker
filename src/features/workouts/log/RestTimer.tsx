import { useCallback, useEffect, useState } from 'react';
import { ClockIcon, XIcon } from '@/components/ui/Icons';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/time';
import { cn } from '@/utils/cn';
import { alertRestOver, loadRestTimer, primeAudio, saveRestTimer, type RestTimerState } from './restTimerStore';

export interface RestTimerApi {
  start: (sec: number) => void;
  view: React.ReactNode;
}

/** Rest timer with a floating control bar. `defaultSec` is used for the manual start button. */
export function useRestTimer(defaultSec: number): RestTimerApi {
  const [state, setState] = useState<RestTimerState | null>(() => {
    const s = loadRestTimer();
    return s && s.endsAt > Date.now() ? s : null;
  });
  const [justFinished, setJustFinished] = useState(false);

  const update = useCallback((s: RestTimerState | null) => {
    setState(s);
    saveRestTimer(s);
  }, []);

  const start = useCallback(
    (sec: number) => {
      primeAudio();
      setJustFinished(false);
      update({ endsAt: Date.now() + sec * 1000, totalSec: sec });
    },
    [update],
  );

  // Fire the alert exactly when the timer ends.
  useEffect(() => {
    if (!state) return;
    const ms = state.endsAt - Date.now();
    const t = setTimeout(() => {
      alertRestOver();
      update(null);
      setJustFinished(true);
    }, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [state, update]);

  useEffect(() => {
    if (!justFinished) return;
    const t = setTimeout(() => setJustFinished(false), 4000);
    return () => clearTimeout(t);
  }, [justFinished]);

  return { start, view: <RestTimerBar state={state} justFinished={justFinished} defaultSec={defaultSec} start={start} update={update} /> };
}

function RestTimerBar({
  state,
  justFinished,
  defaultSec,
  start,
  update,
}: {
  state: RestTimerState | null;
  justFinished: boolean;
  defaultSec: number;
  start: (sec: number) => void;
  update: (s: RestTimerState | null) => void;
}) {
  const now = useNow(state ? 250 : 60_000);
  const position = 'fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 px-3 pb-2';

  if (justFinished) {
    return (
      <div className={position} role="status" aria-live="assertive">
        <div className="mx-auto max-w-xl rounded-2xl bg-accent px-4 py-3 text-center font-semibold text-accent-ink shadow-lg">
          Rest over — time for your next set 💪
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40">
        <button
          type="button"
          onClick={() => start(defaultSec)}
          className="flex h-11 items-center gap-2 rounded-full border border-border bg-surface-2 px-4 text-sm shadow-lg"
        >
          <ClockIcon width={18} height={18} /> Rest {formatDuration(defaultSec)}
        </button>
      </div>
    );
  }

  const remaining = Math.max(0, (state.endsAt - now) / 1000);
  const progress = Math.min(1, 1 - remaining / state.totalSec);
  const adjust = (delta: number) => {
    const endsAt = state.endsAt + delta * 1000;
    if (endsAt <= Date.now()) update(null);
    else update({ endsAt, totalSec: Math.max(1, state.totalSec + delta) });
  };

  return (
    <div className={position}>
      <div className="relative mx-auto max-w-xl overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-lg">
        <div className="absolute inset-y-0 left-0 bg-accent/20 transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
        <div className="relative flex items-center gap-2 px-3 py-2">
          <div className="flex-1" role="timer" aria-live="off" aria-label={`Rest timer, ${Math.ceil(remaining)} seconds left`}>
            <span className="text-xs uppercase tracking-wide text-muted">Rest</span>
            <span className={cn('ml-2 text-2xl font-bold tabular-nums', remaining <= 10 && 'text-accent')}>
              {formatDuration(Math.ceil(remaining))}
            </span>
          </div>
          <button type="button" onClick={() => adjust(-15)} className="h-10 rounded-lg border border-border px-3 text-sm" aria-label="Subtract 15 seconds">
            −15
          </button>
          <button type="button" onClick={() => adjust(15)} className="h-10 rounded-lg border border-border px-3 text-sm" aria-label="Add 15 seconds">
            +15
          </button>
          <button type="button" onClick={() => update(null)} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted" aria-label="Skip rest">
            <XIcon width={18} height={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
