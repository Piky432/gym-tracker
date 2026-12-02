import { Card, CardTitle } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Field';
import { repos } from '@/data';
import { useSettings } from '@/hooks/settingsContext';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/lib/time';

const PRESETS = [60, 90, 120, 150, 180, 240, 300];

export function RestTimerCard() {
  const { restTimerSec, restTimerAuto } = useSettings();
  const set = (s: number) => void repos.settings.update({ restTimerSec: Math.min(600, Math.max(15, s)) });

  return (
    <Card>
      <CardTitle>Rest timer</CardTitle>
      <div className="flex flex-col gap-4">
        <Toggle
          label="Start automatically"
          description="Starts the timer each time you log a set."
          checked={restTimerAuto}
          onChange={(v) => void repos.settings.update({ restTimerAuto: v })}
        />
        <div>
          <span className="text-sm font-medium text-muted">Default length</span>
          <div className="mt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Decrease by 15 seconds"
              className="h-12 w-12 rounded-xl border border-border bg-surface-2 text-xl"
              onClick={() => set(restTimerSec - 15)}
            >
              −
            </button>
            <output aria-live="polite" className="text-3xl font-bold tabular-nums">
              {formatDuration(restTimerSec)}
            </output>
            <button
              type="button"
              aria-label="Increase by 15 seconds"
              className="h-12 w-12 rounded-xl border border-border bg-surface-2 text-xl"
              onClick={() => set(restTimerSec + 15)}
            >
              +
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => set(p)}
                className={cn(
                  'h-8 rounded-lg px-3 text-sm border',
                  p === restTimerSec ? 'border-accent text-accent' : 'border-border text-muted',
                )}
              >
                {formatDuration(p)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
