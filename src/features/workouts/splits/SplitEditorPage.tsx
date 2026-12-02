import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { TextInput } from '@/components/ui/Field';
import { PlusIcon, TrashIcon } from '@/components/ui/Icons';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { SortableList, DragHandle } from '@/components/ui/SortableList';
import { repos } from '@/data';
import type { Split, SplitDay } from '@/data/types';
import { SplitDayCard } from './SplitDayCard';

const uid = () => crypto.randomUUID();

export function SplitEditorPage() {
  const { splitId = '' } = useParams();
  const navigate = useNavigate();
  const [split, setSplit] = useState<Split | null | undefined>(undefined);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [openDayId, setOpenDayId] = useState<string | null>(null);
  const saveChain = useRef(Promise.resolve());

  useEffect(() => {
    let alive = true;
    void repos.splits.get(splitId).then((s) => {
      if (alive) setSplit(s ?? null);
    });
    return () => {
      alive = false;
    };
  }, [splitId]);

  /** Updates local state and persists (saves are serialized so they land in order). */
  function update(fn: (s: Split) => Split) {
    setSplit((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveChain.current = saveChain.current.then(() => repos.splits.save(next));
      return next;
    });
  }
  const updateDay = (dayId: string, fn: (d: SplitDay) => SplitDay) =>
    update((s) => ({ ...s, days: s.days.map((d) => (d.id === dayId ? fn(d) : d)) }));

  if (split === undefined) return <LoadingState />;
  if (split === null)
    return (
      <>
        <BackLink to="/workouts/splits" label="Splits" />
        <EmptyState title="Split not found" />
      </>
    );

  return (
    <>
      <BackLink to="/workouts/splits" label="Splits" />
      <h1 className="sr-only">Edit split: {split.name}</h1>
      <div className="flex flex-col gap-4 pt-2">
        <Card className="flex flex-col gap-3">
          <TextInput label="Split name" value={split.name} onChange={(e) => update((s) => ({ ...s, name: e.target.value }))} maxLength={40} />
          {split.isActive ? (
            <p className="text-sm text-accent">✓ This is your active split. Workouts are suggested from it.</p>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                void repos.splits.setActive(split.id);
                setSplit({ ...split, isActive: true });
              }}
            >
              Make this my active split
            </Button>
          )}
        </Card>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Days (in order)</h2>
          <span className="text-xs text-muted">Drag ⠿ to reorder</span>
        </div>

        <SortableList
          items={split.days}
          onReorder={(days) => update((s) => ({ ...s, days }))}
          className="flex flex-col gap-3"
          renderItem={(day, handle, i) => (
            <SplitDayCard
              day={day}
              index={i}
              open={openDayId === day.id}
              onToggle={() => setOpenDayId((o) => (o === day.id ? null : day.id))}
              dragHandle={<DragHandle handle={handle} label={`Reorder ${day.name}`} />}
              onChange={(fn) => updateDay(day.id, fn)}
              onDelete={() => update((s) => ({ ...s, days: s.days.filter((d) => d.id !== day.id) }))}
            />
          )}
        />

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              const d: SplitDay = { id: uid(), name: `Day ${split.days.filter((x) => !x.isRest).length + 1}`, isRest: false, exercises: [] };
              update((s) => ({ ...s, days: [...s.days, d] }));
              setOpenDayId(d.id);
            }}
          >
            <PlusIcon width={18} height={18} /> Training day
          </Button>
          <Button
            variant="secondary"
            onClick={() => update((s) => ({ ...s, days: [...s.days, { id: uid(), name: 'Rest', isRest: true, exercises: [] }] }))}
          >
            <PlusIcon width={18} height={18} /> Rest day
          </Button>
        </div>

        <Button variant="danger" className="mt-4" onClick={() => setConfirmDelete(true)}>
          <TrashIcon width={18} height={18} /> Delete split
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${split.name}?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          void repos.splits.delete(split.id).then(() => navigate('/workouts/splits'));
        }}
        message="Your past workouts are kept; only the template is removed."
      />
    </>
  );
}
