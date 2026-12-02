import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoadingState } from '@/components/ui/States';
import { repos } from '@/data';
import type { Workout } from '@/data/types';
import { useDraftWorkout } from '@/hooks/data';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/time';
import { countTicked, countUnticked, finishWorkout } from '@/lib/workoutSession';
import { StartWorkout } from './StartWorkout';
import { plural } from '@/utils/plural';
import { WorkoutEditor } from './WorkoutEditor';
import { useSessionExtras } from './useSessionExtras';

export function LogWorkoutPage() {
  const { data: draft, loading } = useDraftWorkout();
  if (loading) return <LoadingState />;
  if (!draft)
    return (
      <>
        <BackLink to="/workouts" label="Workouts" />
        <PageHeader title="Start workout" />
        <StartWorkout />
      </>
    );
  // Keyed by id so a new draft starts with fresh local state.
  return <ActiveWorkout key={draft.id} initial={draft} />;
}

function ActiveWorkout({ initial }: { initial: Workout }) {
  const navigate = useNavigate();
  const [w, setW] = useState(initial);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const saveChain = useRef(Promise.resolve());
  const now = useNow(1000);
  const extras = useSessionExtras(w);

  // Autosave: every change is written to IndexedDB in order.
  function onChange(next: Workout) {
    setW(next);
    saveChain.current = saveChain.current.then(() => repos.workouts.save(next));
  }

  // Make sure the last write lands if the app is backgrounded.
  useEffect(() => {
    const flush = () => void saveChain.current;
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  async function finish(mode: 'all' | 'ticked') {
    await saveChain.current;
    const done = finishWorkout(w, mode, Date.now());
    if (done.exercises.length === 0) {
      setFinishing(false);
      return;
    }
    await repos.workouts.save(done);
    void navigate(`/workouts/history/${done.id}`, { replace: true });
  }

  const unticked = countUnticked(w);
  const ticked = countTicked(w);

  return (
    <>
      <WorkoutEditor
        workout={w}
        onChange={onChange}
        onSetLogged={extras.onSetLogged}
        prSetIds={extras.prSetIds}
        header={
          <div className="sticky top-0 z-30 -mx-4 flex items-center justify-between gap-3 border-b border-border bg-bg/95 px-4 py-2 backdrop-blur">
            <div className="min-w-0">
              <h1 className="sr-only">Active workout: {w.name}</h1>
              <input
                aria-label="Workout name"
                value={w.name}
                onChange={(e) => onChange({ ...w, name: e.target.value })}
                className="w-full truncate bg-transparent text-xl font-bold outline-none"
                maxLength={40}
              />
              <p className="text-xs text-muted tabular-nums">
                {formatDuration((now - w.startedAt) / 1000)} · {plural(ticked, 'set')} logged
              </p>
            </div>
            <Button onClick={() => setFinishing(true)}>Finish</Button>
          </div>
        }
        footer={
          <Card className="mt-2 flex flex-col gap-2 border-dashed">
            <p className="text-center text-xs text-muted">Saved automatically. You can close the app and come back.</p>
            <Button variant="danger" onClick={() => setDiscarding(true)}>
              Discard workout
            </Button>
          </Card>
        }
      />
      {extras.overlay}

      <Dialog
        open={finishing}
        onClose={() => setFinishing(false)}
        title={ticked + unticked === 0 ? 'Nothing to save yet' : 'Finish workout?'}
        footer={
          ticked + unticked === 0 ? (
            <Button variant="ghost" onClick={() => setFinishing(false)}>
              Keep going
            </Button>
          ) : unticked > 0 ? (
            <div className="flex w-full flex-col gap-2">
              <Button onClick={() => void finish('all')}>Tick all & save ({plural(ticked + unticked, 'set')})</Button>
              {ticked > 0 && (
                <Button variant="secondary" onClick={() => void finish('ticked')}>
                  Save only ticked ({plural(ticked, 'set')})
                </Button>
              )}
              <Button variant="ghost" onClick={() => setFinishing(false)}>
                Keep going
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setFinishing(false)}>
                Keep going
              </Button>
              <Button onClick={() => void finish('ticked')}>Save workout</Button>
            </>
          )
        }
      >
        {ticked + unticked === 0
          ? 'Log at least one set with reps before finishing, or discard this workout.'
          : unticked > 0
            ? `${unticked} set${unticked === 1 ? ' is' : 's are'} filled in but not ticked. Did you do them?`
            : `${plural(ticked, 'set')} in ${formatDuration((now - w.startedAt) / 1000)}.`}
      </Dialog>

      <ConfirmDialog
        open={discarding}
        title="Discard this workout?"
        confirmLabel="Discard"
        danger
        onCancel={() => setDiscarding(false)}
        onConfirm={() => {
          void saveChain.current.then(() => repos.workouts.delete(w.id));
        }}
        message="Everything logged in this session will be deleted."
      />
    </>
  );
}
