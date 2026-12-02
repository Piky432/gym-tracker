import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { SelectInput, TextInput } from '@/components/ui/Field';
import { repos } from '@/data';
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '@/data/types';

/** Create or rename an exercise. Calls `onSaved` with the saved exercise. */
export function ExerciseFormDialog({
  exercise,
  existing,
  initialName = '',
  onClose,
  onSaved,
}: {
  exercise?: Exercise;
  existing: readonly Exercise[];
  initialName?: string;
  onClose: () => void;
  onSaved?: (e: Exercise) => void;
}) {
  const [name, setName] = useState(exercise?.name ?? initialName);
  const [group, setGroup] = useState<MuscleGroup>(exercise?.muscleGroup ?? 'Chest');
  const trimmed = name.trim();
  const duplicate = existing.some((e) => e.id !== exercise?.id && e.name.toLowerCase() === trimmed.toLowerCase());

  async function save() {
    if (!trimmed || duplicate) return;
    if (exercise) {
      await repos.exercises.update(exercise.id, { name: trimmed, muscleGroup: group });
      onSaved?.({ ...exercise, name: trimmed, muscleGroup: group });
    } else {
      onSaved?.(await repos.exercises.add({ name: trimmed, muscleGroup: group, isCustom: true }));
    }
    onClose();
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={exercise ? 'Edit exercise' : 'New exercise'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={!trimmed || duplicate}>
            Save
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-3 text-text"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <TextInput label="Name" value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={60} />
        {duplicate && <p className="text-sm text-warn">An exercise with this name already exists.</p>}
        <SelectInput label="Muscle group" value={group} onChange={(e) => setGroup(e.target.value as MuscleGroup)}>
          {MUSCLE_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </SelectInput>
      </form>
    </Dialog>
  );
}
