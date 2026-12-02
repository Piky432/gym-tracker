import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { DumbbellIcon } from '@/components/ui/Icons';
import { EmptyState } from '@/components/ui/States';
import type { Split, SplitDay } from '@/data/types';
import { useCompletedWorkouts, useSplits } from '@/hooks/data';
import { useRotation } from '../useRotation';
import { startWorkout } from './createDraft';

export function StartWorkout() {
  const { data: splits } = useSplits();
  const { data: completed } = useCompletedWorkouts();
  const { split, suggestion } = useRotation(splits, completed);
  const [busy, setBusy] = useState(false);
  const [showOther, setShowOther] = useState(false);

  async function go(from?: { split: Split; day: SplitDay }) {
    setBusy(true);
    await startWorkout(from); // the page re-renders into the editor once the draft exists
  }

  const next = suggestion?.next ?? null;
  const others = (splits ?? []).filter((s) => !s.isActive);

  return (
    <div className="flex flex-col gap-4">
      {split && next ? (
        <Card className="border-accent/40">
          <CardTitle>{suggestion?.restToday ? 'Rest day' : suggestion?.trainedToday ? 'Already trained today' : 'Up next'}</CardTitle>
          {suggestion?.restToday && <p className="mb-2 text-sm text-muted">Your split has a rest day today. Next up is:</p>}
          <p className="text-2xl font-bold">{next.name}</p>
          <p className="mb-4 text-sm text-muted">
            {split.name} · {next.exercises.length} exercises
          </p>
          <Button size="lg" block disabled={busy} onClick={() => void go({ split, day: next })}>
            Start {next.name}
          </Button>
        </Card>
      ) : (
        <EmptyState title="No active split" icon={<DumbbellIcon width={32} height={32} />}>
          <Link to="/workouts/splits" className="text-accent underline">
            Create a split
          </Link>{' '}
          to get suggested workouts, or start a blank one.
        </EmptyState>
      )}

      {split && split.days.some((d) => !d.isRest) && (
        <Card>
          <CardTitle>Choose a day</CardTitle>
          <div className="grid grid-cols-2 gap-2">
            {split.days
              .filter((d) => !d.isRest)
              .map((d) => (
                <Button key={d.id} variant="secondary" disabled={busy} onClick={() => void go({ split, day: d })}>
                  {d.name}
                </Button>
              ))}
          </div>
          {others.length > 0 && (
            <>
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowOther((v) => !v)}>
                {showOther ? 'Hide other splits' : 'Days from other splits'}
              </Button>
              {showOther &&
                others.map((s) => (
                  <div key={s.id} className="mt-2">
                    <p className="mb-1 text-xs text-muted">{s.name}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {s.days
                        .filter((d) => !d.isRest)
                        .map((d) => (
                          <Button key={d.id} variant="secondary" size="sm" disabled={busy} onClick={() => void go({ split: s, day: d })}>
                            {d.name}
                          </Button>
                        ))}
                    </div>
                  </div>
                ))}
            </>
          )}
        </Card>
      )}

      <Button variant="secondary" size="lg" disabled={busy} onClick={() => void go()}>
        Start a blank workout
      </Button>
    </div>
  );
}
