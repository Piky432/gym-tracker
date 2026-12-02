import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MoreIcon, PlusIcon } from '@/components/ui/Icons';
import type { Exercise, SetEntry, UnitSystem, WorkoutExercise } from '@/data/types';
import { editSetWithCarry, formatSetsShort, nextSet } from '@/lib/workoutSession';
import { weightUnit } from '@/lib/units';
import { SetRow } from './SetRow';

export function ExerciseLogCard({
  ex,
  exercise,
  units,
  lastSets,
  prSetIds,
  isFirst,
  isLast,
  onChange,
  onSetLogged,
  onMove,
  onSwap,
  onRemove,
}: {
  ex: WorkoutExercise;
  exercise: Exercise | undefined;
  units: UnitSystem;
  lastSets: SetEntry[] | undefined;
  prSetIds?: ReadonlySet<string>;
  isFirst: boolean;
  isLast: boolean;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
  onSetLogged?: () => void;
  onMove: (dir: -1 | 1) => void;
  onSwap: () => void;
  onRemove: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const updateSet = (id: string, patch: Partial<SetEntry>) =>
    onChange((e) => ({ ...e, sets: editSetWithCarry(e.sets, id, patch) }));

  return (
    <Card className="p-3">
      <div className="mb-2 flex items-start justify-between gap-2 px-1">
        <div>
          <h3 className="text-lg font-semibold leading-tight">
            {exercise ? (
              <Link to={`/workouts/exercises/${exercise.id}`} className="hover:underline">
                {exercise.name}
              </Link>
            ) : (
              'Unknown exercise'
            )}
          </h3>
          <p className="text-xs text-muted">
            {ex.target && `${ex.target.sets} × ${ex.target.repMin}–${ex.target.repMax} reps · `}
            {lastSets ? `Last time: ${formatSetsShort(lastSets, units)}` : 'First time — no history yet'}
          </p>
        </div>
        <button type="button" aria-label="Exercise options" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="p-1 text-muted">
          <MoreIcon width={20} height={20} />
        </button>
      </div>
      {menu && (
        <div className="mb-2 grid grid-cols-4 gap-1.5">
          <Button size="sm" variant="secondary" disabled={isFirst} onClick={() => onMove(-1)}>
            ↑ Up
          </Button>
          <Button size="sm" variant="secondary" disabled={isLast} onClick={() => onMove(1)}>
            ↓ Down
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { setMenu(false); onSwap(); }}>
            Swap
          </Button>
          <Button size="sm" variant="danger" onClick={onRemove}>
            Remove
          </Button>
        </div>
      )}
      <div className="flex items-center gap-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted" aria-hidden>
        <span className="w-6 text-center">Set</span>
        <span className="flex-1 text-center">{weightUnit(units)}</span>
        <span className="w-2" />
        <span className="flex-1 text-center">Reps</span>
        <span className="w-[4.5rem]" />
      </div>
      <div className="flex flex-col gap-1.5">
        {ex.sets.map((s, i) => (
          <SetRow
            key={s.id}
            set={s}
            index={i}
            exerciseName={exercise?.name ?? 'Exercise'}
            units={units}
            isPr={prSetIds?.has(s.id)}
            onChange={(patch) => updateSet(s.id, patch)}
            onToggle={() => {
              const logging = s.loggedAt === undefined;
              updateSet(s.id, { loggedAt: logging ? Date.now() : undefined });
              if (logging && s.reps > 0) onSetLogged?.();
            }}
            onDelete={() => onChange((e) => ({ ...e, sets: e.sets.filter((x) => x.id !== s.id) }))}
          />
        ))}
      </div>
      <Button variant="ghost" block className="mt-1.5" onClick={() => onChange((e) => ({ ...e, sets: [...e.sets, nextSet(e.sets)] }))}>
        <PlusIcon width={18} height={18} /> Add set
      </Button>
    </Card>
  );
}
