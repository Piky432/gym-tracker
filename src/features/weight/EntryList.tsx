import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import type { WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate } from '@/lib/dates';
import { formatWeight } from '@/lib/units';
import { EditWeightDialog } from './EditWeightDialog';

const PAGE = 14;

export function EntryList({ entries }: { entries: WeightEntry[] }) {
  const { units } = useSettings();
  const [editing, setEditing] = useState<WeightEntry | null>(null);
  const [shown, setShown] = useState(PAGE);
  const sorted = [...entries].reverse();
  if (sorted.length === 0) return null;

  return (
    <Card>
      <CardTitle>All weigh-ins</CardTitle>
      <ul className="divide-y divide-border">
        {sorted.slice(0, shown).map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => setEditing(e)}
              className="flex w-full items-center justify-between gap-3 py-2.5 text-left"
              aria-label={`Edit ${format(fromISODate(e.date), 'MMMM d')} weigh-in`}
            >
              <span>
                <span className="block">{format(fromISODate(e.date), 'EEE, MMM d, yyyy')}</span>
                {e.note && <span className="block text-xs text-muted">{e.note}</span>}
              </span>
              <span className="font-semibold tabular-nums">{formatWeight(e.weightKg, units)}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown < sorted.length && (
        <Button variant="ghost" block className="mt-2" onClick={() => setShown((s) => s + PAGE * 2)}>
          Show more
        </Button>
      )}
      {editing && <EditWeightDialog entry={editing} onClose={() => setEditing(null)} />}
    </Card>
  );
}
