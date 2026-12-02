import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { ChevronRightIcon, ClockIcon, DumbbellIcon } from '@/components/ui/Icons';
import { PageHeader } from '@/components/ui/PageHeader';
import { useCompletedWorkouts, useDraftWorkout, useSplits } from '@/hooks/data';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/time';
import { countTicked } from '@/lib/workoutSession';
import { useRotation } from './useRotation';
import { plural } from '@/utils/plural';
import { startWorkout } from './log/createDraft';
import { WeeklySummaryCard } from './history/WeeklySummaryCard';

export function WorkoutsPage() {
  const { data: draft } = useDraftWorkout();
  const { data: splits } = useSplits();
  const { data: completed } = useCompletedWorkouts();
  const { split, suggestion } = useRotation(splits, completed);
  const now = useNow(30_000);
  const navigate = useNavigate();

  return (
    <>
      <PageHeader title="Workouts" />
      <div className="flex flex-col gap-4">
        {draft ? (
          <Card className="border-accent/50">
            <CardTitle>In progress</CardTitle>
            <p className="text-xl font-bold">{draft.name}</p>
            <p className="mb-3 text-sm text-muted">
              Started {formatDuration((now - draft.startedAt) / 1000)} ago · {plural(countTicked(draft), 'set')} logged
            </p>
            <Link to="/workouts/log">
              <Button size="lg" block>
                Resume workout
              </Button>
            </Link>
          </Card>
        ) : (
          <Card>
            <CardTitle>{suggestion?.restToday ? 'Rest day — next up' : 'Next up'}</CardTitle>
            <p className="text-xl font-bold">{suggestion?.next?.name ?? 'Blank workout'}</p>
            <p className="mb-3 text-sm text-muted">{split ? split.name : 'No active split'}</p>
            <Button
              size="lg"
              block
              onClick={() => {
                const next = suggestion?.next;
                void startWorkout(split && next ? { split, day: next } : undefined).then(() => navigate('/workouts/log'));
              }}
            >
              Start {suggestion?.next?.name ?? 'workout'}
            </Button>
            <Link to="/workouts/log" className="mt-2 block text-center text-sm text-muted underline">
              Choose a different day
            </Link>
          </Card>
        )}

        <WeeklySummaryCard />

        <nav aria-label="Workout sections" className="flex flex-col gap-2">
          <NavRow to="/workouts/history" icon={<ClockIcon width={20} height={20} />} label="History" sub={plural(completed?.length ?? 0, 'workout')} />
          <NavRow to="/workouts/splits" icon={<DumbbellIcon width={20} height={20} />} label="Splits" sub={split ? `Active: ${split.name}` : 'Set up your training split'} />
          <NavRow to="/workouts/exercises" icon={<span aria-hidden>📈</span>} label="Exercises & progress" sub="Library, PRs and charts" />
        </nav>
      </div>
    </>
  );
}

function NavRow({ to, icon, label, sub }: { to: string; icon: ReactNode; label: string; sub: string }) {
  return (
    <Link to={to}>
      <Card className="flex items-center gap-3 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">{icon}</span>
        <span className="flex-1">
          <span className="block font-medium">{label}</span>
          <span className="block text-xs text-muted">{sub}</span>
        </span>
        <ChevronRightIcon width={18} height={18} className="text-muted" />
      </Card>
    </Link>
  );
}
