import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useNavigate, useParams } from 'react-router';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextInput } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { repos } from '@/data';
import type { Workout } from '@/data/types';
import { finishWorkout } from '@/lib/workoutSession';
import { WorkoutEditor } from '../log/WorkoutEditor';

export function EditWorkoutPage() {
  const { workoutId = '' } = useParams();
  const navigate = useNavigate();
  const [w, setW] = useState<Workout | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void repos.workouts.get(workoutId).then((x) => alive && setW(x ?? null));
    return () => {
      alive = false;
    };
  }, [workoutId]);

  if (w === undefined) return <LoadingState />;
  if (w === null) return <EmptyState title="Workout not found" />;

  const date = format(w.startedAt, 'yyyy-MM-dd');
  const time = format(w.startedAt, 'HH:mm');
  const durationMin = w.endedAt ? Math.round((w.endedAt - w.startedAt) / 60000) : null;

  function setStart(nextDate: string, nextTime: string) {
    const d = new Date(`${nextDate}T${nextTime}`);
    if (Number.isNaN(d.getTime()) || !w) return;
    const shift = d.getTime() - w.startedAt;
    setW({ ...w, startedAt: d.getTime(), endedAt: w.endedAt !== undefined ? w.endedAt + shift : undefined });
  }

  async function save() {
    if (!w) return;
    // New sets added while editing are counted as done; 0-rep sets are dropped.
    const done = finishWorkout(w, 'all', Date.now());
    if (done.exercises.length === 0) return;
    await repos.workouts.save(done);
    void navigate(`/workouts/history/${w.id}`, { replace: true });
  }

  return (
    <>
      <BackLink to={`/workouts/history/${w.id}`} label="Cancel" />
      <WorkoutEditor
        workout={w}
        onChange={setW}
        header={
          <Card className="flex flex-col gap-3">
            <TextInput label="Name" value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} maxLength={40} />
            <div className="grid grid-cols-3 gap-2">
              <TextInput label="Date" type="date" value={date} onChange={(e) => setStart(e.target.value, time)} />
              <TextInput label="Start" type="time" value={time} onChange={(e) => setStart(date, e.target.value)} />
              <NumberField
                label="Minutes"
                inputMode="numeric"
                value={durationMin}
                onValueChange={(v) => v !== null && v >= 0 && v < 1440 && setW({ ...w, endedAt: w.startedAt + Math.round(v) * 60000 })}
              />
            </div>
          </Card>
        }
        footer={
          <div className="sticky bottom-20 z-20 grid grid-cols-2 gap-2 pt-2">
            <Button variant="secondary" onClick={() => void navigate(`/workouts/history/${w.id}`)}>
              Cancel
            </Button>
            <Button onClick={() => void save()}>Save changes</Button>
          </div>
        }
      />
    </>
  );
}
