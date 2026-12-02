import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { PlusIcon, SearchIcon } from '@/components/ui/Icons';
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '@/data/types';
import { useExercises } from '@/hooks/data';
import { cn } from '@/utils/cn';
import { ExerciseFormDialog } from './ExerciseFormDialog';

/** Searchable exercise chooser with an inline "create custom exercise" option. */
export function ExercisePicker({
  title = 'Add exercise',
  onPick,
  onClose,
  excludeIds = [],
}: {
  title?: string;
  onPick: (e: Exercise) => void;
  onClose: () => void;
  excludeIds?: readonly string[];
}) {
  const { data: all = [] } = useExercises();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'All'>('All');
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all
      .filter((e) => !excludeIds.includes(e.id))
      .filter((e) => group === 'All' || e.muscleGroup === group)
      .filter((e) => !needle || e.name.toLowerCase().includes(needle));
  }, [all, q, group, excludeIds]);

  if (creating) {
    return (
      <ExerciseFormDialog
        existing={all}
        initialName={q.trim()}
        onClose={() => setCreating(false)}
        onSaved={(e) => onPick(e)}
      />
    );
  }

  return (
    <Dialog open onClose={onClose} title={title}>
      <div className="flex flex-col gap-3 text-text">
        <div className="relative">
          <SearchIcon width={18} height={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Search exercises"
            placeholder="Search exercises"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-surface-2 pl-10 pr-3 outline-none focus:border-accent"
          />
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {(['All', ...MUSCLE_GROUPS] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              aria-pressed={group === g}
              className={cn(
                'h-8 shrink-0 rounded-lg border px-3 text-xs',
                group === g ? 'border-accent text-accent' : 'border-border text-muted',
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto">
          {list.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => onPick(e)} className="flex w-full items-center justify-between py-3 text-left">
                <span>{e.name}</span>
                <span className="text-xs text-muted">{e.muscleGroup}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="py-6 text-center text-sm text-muted">No matches.</li>}
        </ul>
        <Button variant="secondary" onClick={() => setCreating(true)}>
          <PlusIcon width={18} height={18} /> {q.trim() ? `Create "${q.trim()}"` : 'Create custom exercise'}
        </Button>
      </div>
    </Dialog>
  );
}
