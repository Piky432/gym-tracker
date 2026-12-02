import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextInput, Toggle } from '@/components/ui/Field';
import { ChevronDownIcon, PlusIcon, TrashIcon, XIcon } from '@/components/ui/Icons';
import { NumberField } from '@/components/ui/NumberField';
import { DragHandle, SortableList } from '@/components/ui/SortableList';
import type { SplitDay, TemplateExercise } from '@/data/types';
import { useExerciseMap } from '@/hooks/useExerciseMap';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { cn } from '@/utils/cn';

export function SplitDayCard({
  day,
  index,
  open,
  onToggle,
  dragHandle,
  onChange,
  onDelete,
}: {
  day: SplitDay;
  index: number;
  open: boolean;
  onToggle: () => void;
  dragHandle: ReactNode;
  onChange: (fn: (d: SplitDay) => SplitDay) => void;
  onDelete: () => void;
}) {
  const names = useExerciseMap();
  const [picking, setPicking] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const updateEx = (id: string, patch: Partial<TemplateExercise>) =>
    onChange((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  return (
    <Card className={cn('p-0', day.isRest && 'border-dashed')}>
      <div className="flex items-center gap-1 py-1 pl-1 pr-2">
        {dragHandle}
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex flex-1 items-center justify-between gap-2 py-2 text-left">
          <span>
            <span className="mr-2 text-xs text-muted tabular-nums">{index + 1}</span>
            <span className={cn('font-semibold', day.isRest && 'text-muted')}>{day.name}</span>
            {!day.isRest && <span className="ml-2 text-xs text-muted">{day.exercises.length} exercises</span>}
          </span>
          <ChevronDownIcon width={18} height={18} className={cn('text-muted transition-transform', open && 'rotate-180')} />
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t border-border p-4">
          <TextInput label="Day name" value={day.name} onChange={(e) => onChange((d) => ({ ...d, name: e.target.value }))} maxLength={30} />
          <Toggle label="Rest day" checked={day.isRest} onChange={(v) => onChange((d) => ({ ...d, isRest: v }))} />

          {!day.isRest && (
            <>
              <SortableList
                items={day.exercises}
                onReorder={(exercises) => onChange((d) => ({ ...d, exercises }))}
                className="flex flex-col gap-2"
                renderItem={(ex, handle) => (
                  <div className="rounded-xl border border-border bg-surface-2 p-2">
                    <div className="flex items-center gap-1">
                      <DragHandle handle={handle} label={`Reorder ${names.get(ex.exerciseId)?.name ?? 'exercise'}`} />
                      <span className="flex-1 font-medium">{names.get(ex.exerciseId)?.name ?? 'Unknown exercise'}</span>
                      <button
                        type="button"
                        aria-label="Remove exercise"
                        onClick={() => onChange((d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== ex.id) }))}
                        className="p-2 text-muted hover:text-danger"
                      >
                        <XIcon width={16} height={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 px-1 pb-1">
                      <NumberField label="Sets" value={ex.targetSets} inputMode="numeric" onValueChange={(v) => v !== null && v >= 1 && v <= 20 && updateEx(ex.id, { targetSets: Math.round(v) })} />
                      <NumberField label="Min reps" value={ex.repMin} inputMode="numeric" onValueChange={(v) => v !== null && v >= 1 && v <= 100 && updateEx(ex.id, { repMin: Math.round(v), repMax: Math.max(ex.repMax, Math.round(v)) })} />
                      <NumberField label="Max reps" value={ex.repMax} inputMode="numeric" onValueChange={(v) => v !== null && v >= ex.repMin && v <= 100 && updateEx(ex.id, { repMax: Math.round(v) })} />
                    </div>
                  </div>
                )}
              />
              <Button variant="secondary" onClick={() => setPicking(true)}>
                <PlusIcon width={18} height={18} /> Add exercise
              </Button>
            </>
          )}
          <Button
            variant={confirmRemove ? 'danger' : 'ghost'}
            className={confirmRemove ? undefined : 'text-danger'}
            onClick={() => (confirmRemove || (day.exercises.length === 0) ? onDelete() : setConfirmRemove(true))}
          >
            <TrashIcon width={16} height={16} /> {confirmRemove ? `Tap again to remove ${day.name}` : 'Remove this day'}
          </Button>
        </div>
      )}

      {picking && (
        <ExercisePicker
          excludeIds={day.exercises.map((e) => e.exerciseId)}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            onChange((d) => ({
              ...d,
              exercises: [...d.exercises, { id: crypto.randomUUID(), exerciseId: e.id, targetSets: 3, repMin: 8, repMax: 12 }],
            }));
            setPicking(false);
          }}
        />
      )}
    </Card>
  );
}
