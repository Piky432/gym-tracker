import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { ChevronRightIcon, PencilIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/Icons';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoadingState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { repos } from '@/data';
import { MUSCLE_GROUPS, type Exercise } from '@/data/types';
import { useCompletedWorkouts, useDraftWorkout, useExercises, useSplits } from '@/hooks/data';
import { ExerciseFormDialog } from './ExerciseFormDialog';

export function ExerciseLibraryPage() {
  const { data: exercises } = useExercises();
  const { data: workouts = [] } = useCompletedWorkouts();
  const { data: splits = [] } = useSplits();
  const { data: draft } = useDraftWorkout();
  const { toast, toastView } = useToast();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Exercise | null>(null);

  const used = useMemo(() => {
    const s = new Set<string>();
    for (const w of [...workouts, ...(draft ? [draft] : [])]) for (const e of w.exercises) s.add(e.exerciseId);
    for (const sp of splits) for (const d of sp.days) for (const e of d.exercises) s.add(e.exerciseId);
    return s;
  }, [workouts, splits, draft]);

  if (!exercises) return <LoadingState />;
  const needle = q.trim().toLowerCase();
  const filtered = exercises.filter((e) => !needle || e.name.toLowerCase().includes(needle));

  return (
    <>
      <BackLink to="/workouts" label="Workouts" />
      <PageHeader
        title="Exercise library"
        subtitle={`${exercises.length} exercises`}
        action={
          <Button size="sm" onClick={() => setEditing('new')}>
            <PlusIcon width={16} height={16} /> New
          </Button>
        }
      />
      <div className="relative mb-4">
        <SearchIcon width={18} height={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          aria-label="Search exercises"
          placeholder="Search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-3 outline-none focus:border-accent"
        />
      </div>
      <div className="flex flex-col gap-4">
        {MUSCLE_GROUPS.map((g) => {
          const items = filtered.filter((e) => e.muscleGroup === g);
          if (!items.length) return null;
          return (
            <Card key={g} className="p-0">
              <h2 className="px-4 pt-3 text-sm font-semibold uppercase tracking-wide text-muted">{g}</h2>
              <ul className="divide-y divide-border">
                {items.map((e) => (
                  <li key={e.id} className="flex items-center gap-1 pl-4 pr-2">
                    <Link to={`/workouts/exercises/${e.id}`} className="flex flex-1 items-center justify-between py-3">
                      <span>
                        {e.name}
                        {e.isCustom && <span className="ml-2 text-[10px] uppercase text-accent">custom</span>}
                      </span>
                      <ChevronRightIcon width={16} height={16} className="text-muted" />
                    </Link>
                    <button type="button" aria-label={`Edit ${e.name}`} onClick={() => setEditing(e)} className="p-2 text-muted hover:text-text">
                      <PencilIcon width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${e.name}`}
                      onClick={() =>
                        used.has(e.id)
                          ? toast(`${e.name} is used in a split or workout, so it can't be deleted.`, 'info')
                          : setDeleting(e)
                      }
                      className="p-2 text-muted hover:text-danger"
                    >
                      <TrashIcon width={16} height={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      {editing && (
        <ExerciseFormDialog
          exercise={editing === 'new' ? undefined : editing}
          existing={exercises}
          onClose={() => setEditing(null)}
          onSaved={(e) => toast(`Saved ${e.name}`, 'success')}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? ''}?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void repos.exercises.delete(deleting.id);
          setDeleting(null);
        }}
        message="It isn't used anywhere yet, so nothing else changes."
      />
      {toastView}
    </>
  );
}
