import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { ChevronRightIcon, PlusIcon } from '@/components/ui/Icons';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { SPLIT_PRESETS, type SplitPreset } from '@/data/seed/splitPresets';
import { createAndSaveSplit } from './splitActions';
import { useSplits } from '@/hooks/data';

export function SplitsPage() {
  const { data: splits } = useSplits();
  const [choosing, setChoosing] = useState(false);
  const navigate = useNavigate();

  async function create(preset: SplitPreset) {
    const split = await createAndSaveSplit(preset, (splits ?? []).length === 0);
    setChoosing(false);
    void navigate(`/workouts/splits/${split.id}`);
  }

  if (!splits) return <LoadingState />;
  return (
    <>
      <BackLink to="/workouts" label="Workouts" />
      <PageHeader
        title="Splits"
        action={
          <Button size="sm" onClick={() => setChoosing(true)}>
            <PlusIcon width={16} height={16} /> New split
          </Button>
        }
      />
      {splits.length === 0 ? (
        <EmptyState title="No splits yet">
          A split is your weekly plan, like Push/Pull/Legs. Create one to get suggested workouts.
          <div className="mt-4">
            <Button onClick={() => setChoosing(true)}>Create a split</Button>
          </div>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {splits.map((s) => (
            <li key={s.id}>
              <Link to={`/workouts/splits/${s.id}`}>
                <Card className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {s.name}
                      {s.isActive && (
                        <span className="ml-2 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
                          Active
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {s.days.filter((d) => !d.isRest).map((d) => d.name).join(' · ') || 'No training days'}
                    </p>
                  </div>
                  <ChevronRightIcon width={18} height={18} className="shrink-0 text-muted" />
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={choosing} onClose={() => setChoosing(false)} title="Start from a template">
        <ul className="flex flex-col gap-2 text-text">
          {SPLIT_PRESETS.map((p) => (
            <li key={p.value}>
              <button
                type="button"
                onClick={() => void create(p.value)}
                className="w-full rounded-xl border border-border bg-surface-2 p-3 text-left hover:border-accent"
              >
                <span className="block font-medium">{p.label}</span>
                <span className="block text-xs text-muted">{p.description}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs">You can rename, reorder and edit everything afterwards.</p>
      </Dialog>
    </>
  );
}
