import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { TextInput } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { repos } from '@/data';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate, isISODate, todayISO } from '@/lib/dates';
import { formatWeight, fromDisplayWeight, weightUnit } from '@/lib/units';
import type { WeightEntry } from '@/data/types';

/** Quick "log today's weight" form. Used on the Weight tab and the Home dashboard. */
export function WeightLogForm({ compact, onSaved }: { compact?: boolean; onSaved?: (msg: string) => void }) {
  const { units } = useSettings();
  const [value, setValue] = useState<number | null>(null);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [conflict, setConflict] = useState<WeightEntry | null>(null);

  const valid = value !== null && value > 0 && value < 1500 && isISODate(date) && date <= todayISO();

  async function save(force = false) {
    if (!valid || value === null) return;
    if (!force) {
      const existing = await repos.weights.getByDate(date);
      if (existing) {
        setConflict(existing);
        return;
      }
    }
    const kg = fromDisplayWeight(value, units);
    await repos.weights.upsert({ date, weightKg: kg, note: note.trim() || undefined });
    setConflict(null);
    setValue(null);
    setNote('');
    onSaved?.(`Logged ${formatWeight(kg, units)} for ${format(fromISODate(date), 'EEE MMM d')}`);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="flex flex-col gap-3"
    >
      <div className="flex gap-2">
        <NumberField
          label="Weight"
          hideLabel={compact}
          placeholder={compact ? 'Weight' : `Today's weight (${weightUnit(units)})`}
          value={value}
          onValueChange={setValue}
          suffix={weightUnit(units)}
          className="flex-1"
          inputClassName="h-14 text-xl font-semibold"
        />
        {compact && (
          <Button type="submit" size="lg" disabled={!valid} className="h-14 self-end">
            Log
          </Button>
        )}
      </div>
      {!compact && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <TextInput label="Date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
            <TextInput label="Note (optional)" placeholder="e.g. high sodium" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
          </div>
          <Button type="submit" size="lg" block disabled={!valid}>
            Save weight
          </Button>
        </>
      )}
      <ConfirmDialog
        open={conflict !== null}
        title="Overwrite this day?"
        confirmLabel="Overwrite"
        onCancel={() => setConflict(null)}
        onConfirm={() => void save(true)}
        message={
          conflict && (
            <p>
              You already logged {formatWeight(conflict.weightKg, units)} on{' '}
              {format(fromISODate(conflict.date), 'EEEE, MMM d')}. Replace it
              {value !== null ? ` with ${value} ${weightUnit(units)}` : ''}?
            </p>
          )
        }
      />
    </form>
  );
}
