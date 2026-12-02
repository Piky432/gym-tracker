import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { startWorkout } from '@/features/workouts/log/createDraft';
import { useRotation } from '@/features/workouts/useRotation';
import { useCompletedWorkouts, useDraftWorkout, useSplits } from '@/hooks/data';
import { countTicked } from '@/lib/workoutSession';
import { plural } from '@/utils/plural';

export function TodayWorkoutCard() {
  const navigate = useNavigate();
  const { data: draft, loading: draftLoading } = useDraftWorkout();
  const { data: splits } = useSplits();
  const { data: completed } = useCompletedWorkouts();
  const { split, suggestion } = useRotation(splits, completed);
  const [busy, setBusy] = useState(false);

  if (draftLoading || !splits || !completed) return <Card className="h-36 animate-pulse" aria-busy="true" />;

  if (draft) {
    return (
      <Card className="border-accent/50">
        <CardTitle>Workout in progress</CardTitle>
        <p className="text-xl font-bold">{draft.name}</p>
        <p className="mb-3 text-sm text-muted">{plural(countTicked(draft), 'set')} logged so far</p>
        <Link to="/workouts/log">
          <Button size="lg" block>
            Resume
          </Button>
        </Link>
      </Card>
    );
  }

  const next = suggestion?.next;
  const title = !split
    ? "Today's workout"
    : suggestion?.trainedToday
      ? 'Done for today 💪'
      : suggestion?.restToday
        ? 'Rest day'
        : "Today's workout";

  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {split && next ? (
        <>
          <p className="text-2xl font-bold">
            {suggestion?.restToday || suggestion?.trainedToday ? <span className="text-base font-normal text-muted">Next: </span> : null}
            {next.name}
          </p>
          <p className="mb-3 text-sm text-muted">
            {split.name} · {plural(next.exercises.length, 'exercise')}
          </p>
          <Button
            size="lg"
            block
            variant={suggestion?.restToday || suggestion?.trainedToday ? 'secondary' : 'primary'}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void startWorkout({ split, day: next }).then(() => navigate('/workouts/log'));
            }}
          >
            Start {next.name}
          </Button>
          <Link to="/workouts/log" className="mt-2 block text-center text-sm text-muted underline">
            Choose a different day
          </Link>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">Set up a training split to get your next workout suggested here.</p>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/workouts/splits">
              <Button variant="secondary" block>
                Create split
              </Button>
            </Link>
            <Link to="/workouts/log">
              <Button block>Blank workout</Button>
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
