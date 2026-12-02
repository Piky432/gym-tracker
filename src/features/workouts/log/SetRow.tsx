import { useState } from 'react';
import { CheckIcon, MoreIcon, TrashIcon } from '@/components/ui/Icons';
import { NumberField } from '@/components/ui/NumberField';
import type { SetEntry, UnitSystem } from '@/data/types';
import { fromDisplayWeight, roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { cn } from '@/utils/cn';

export function SetRow({
  set,
  index,
  exerciseName,
  units,
  isPr,
  onChange,
  onToggle,
  onDelete,
}: {
  set: SetEntry;
  index: number;
  exerciseName: string;
  units: UnitSystem;
  isPr?: boolean;
  onChange: (patch: Partial<SetEntry>) => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const done = set.loggedAt !== undefined;
  const unit = weightUnit(units);

  return (
    <div className={cn('rounded-xl transition-colors', done ? 'bg-accent/10' : 'bg-surface-2')}>
      <div className="flex items-center gap-1.5 p-1.5">
        <span className="w-6 text-center text-sm font-semibold text-muted tabular-nums" aria-hidden>
          {isPr ? '🏆' : index + 1}
        </span>
        <NumberField
          label={`${exerciseName} set ${index + 1} weight (${unit})`}
          hideLabel
          value={roundTo(toDisplayWeight(set.weightKg, units), 2)}
          onValueChange={(v) => onChange({ weightKg: v === null || v < 0 ? 0 : fromDisplayWeight(v, units) })}
          className="min-w-0 flex-1"
          inputClassName={cn('h-12 px-1 text-center text-lg font-semibold', !done && 'text-muted')}
        />
        <span className="text-muted" aria-hidden>×</span>
        <NumberField
          label={`${exerciseName} set ${index + 1} reps`}
          hideLabel
          inputMode="numeric"
          value={set.reps}
          onValueChange={(v) => onChange({ reps: v === null || v < 0 ? 0 : Math.round(v) })}
          className="min-w-0 flex-1"
          inputClassName={cn('h-12 px-1 text-center text-lg font-semibold', !done && 'text-muted')}
        />
        <button
          type="button"
          aria-label={done ? `Untick ${exerciseName} set ${index + 1}` : `Log ${exerciseName} set ${index + 1}`}
          aria-pressed={done}
          onClick={onToggle}
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 transition-colors',
            done ? 'border-accent bg-accent text-accent-ink' : 'border-border text-muted',
          )}
        >
          <CheckIcon width={22} height={22} />
        </button>
        <button
          type="button"
          aria-label={`More options for ${exerciseName} set ${index + 1}`}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="flex h-12 w-6 shrink-0 items-center justify-center text-muted"
        >
          <MoreIcon width={18} height={18} />
        </button>
      </div>
      {(expanded || set.rpe !== undefined || set.note) && (
        <div className="flex items-end gap-2 px-2 pb-2">
          <NumberField
            label="RPE"
            value={set.rpe ?? null}
            onValueChange={(v) => onChange({ rpe: v === null ? undefined : Math.min(10, Math.max(1, v)) })}
            className="w-20"
            inputClassName="h-10"
          />
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-sm font-medium text-muted">Note</span>
            <input
              value={set.note ?? ''}
              onChange={(e) => onChange({ note: e.target.value || undefined })}
              maxLength={100}
              className="h-10 rounded-xl border border-border bg-surface px-3 outline-none focus:border-accent"
            />
          </label>
          {expanded && (
            <button type="button" aria-label={`Delete ${exerciseName} set ${index + 1}`} onClick={onDelete} className="flex h-10 w-10 items-center justify-center text-muted hover:text-danger">
              <TrashIcon width={18} height={18} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
