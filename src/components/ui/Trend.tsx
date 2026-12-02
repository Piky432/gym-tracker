import type { TrendTone } from '@/lib/weightStats';
import { cn } from '@/utils/cn';

/** Arrow + label coloured by tone (good = green, bad = amber). */
export function Trend({ delta, label, tone }: { delta: number; label: string; tone: TrendTone }) {
  const arrow = delta > 0 ? '▲' : delta < 0 ? '▼' : '•';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 tabular-nums',
        tone === 'good' && 'text-success',
        tone === 'bad' && 'text-warn',
        tone === 'neutral' && 'text-muted',
      )}
    >
      <span aria-hidden className="text-[10px]">{arrow}</span>
      {label}
    </span>
  );
}
