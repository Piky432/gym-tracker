import { BackLink } from '@/components/ui/BackLink';
import { EmptyState } from '@/components/ui/States';

export function ExerciseProgressPage() {
  return (
    <>
      <BackLink to="/workouts/exercises" label="Exercises" />
      <EmptyState title="Progress charts arrive in Phase 5" />
    </>
  );
}
