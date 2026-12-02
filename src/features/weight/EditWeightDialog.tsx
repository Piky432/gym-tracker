import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { TextInput } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { repos } from '@/data';
import type { WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { isISODate, todayISO } from '@/lib/dates';
import { fromDisplayWeight, roundTo, toDisplayWeight, weightUnit } from '@/lib/units';

export function EditWeightDialog({ entry, onClose }: { entry: WeightEntry; onClose: () => void }) {
  const { units } = useSettings();
  const [value, setValue] = useState<number | null>(roundTo(toDisplayWeight(entry.weightKg, units), 2));
  const [date, setDate] = useState(entry.date);
  const [note, setNote] = useState(entry.note ?? '');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const valid = value !== null && value > 0 && isISODate(date) && date <= todayISO();

  async function save() {
    if (!valid || value === null) return;
    if (date !== entry.date && (await repos.weights.getByDate(date))) {
      setError('There is already an entry on that date. Delete it first or pick another date.');
      return;
    }
    // Only rewrite the stored kg if the displayed number actually changed (avoids rounding drift).
    const unchanged = value === roundTo(toDisplayWeight(entry.weightKg, units), 2);
    await repos.weights.update(entry.id, {
      date,
      weightKg: unchanged ? entry.weightKg : fromDisplayWeight(value, units),
      note: note.trim() || undefined,
    });
    onClose();
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit weigh-in"
      footer={
        confirmDelete ? (
          <>
            <span className="mr-auto self-center text-sm text-danger">Delete this entry?</span>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              No
            </Button>
            <Button
              variant="danger"
              onClick={() => void repos.weights.delete(entry.id).then(onClose)}
            >
              Delete
            </Button>
          </>
        ) : (
          <>
            <Button variant="danger" className="mr-auto" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => void save()} disabled={!valid}>
              Save
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-3 text-text">
        <NumberField label="Weight" value={value} onValueChange={setValue} suffix={weightUnit(units)} />
        <TextInput label="Date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        <TextInput label="Note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Dialog>
  );
}
