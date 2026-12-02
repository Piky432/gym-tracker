import { BackLink } from '@/components/ui/BackLink';
import { EmptyState } from '@/components/ui/States';

export function WorkoutDetailPage() {
  return (
    <>
      <BackLink to="/workouts" label="Workouts" />
      <EmptyState title="Workout saved">Details arrive in Phase 5.</EmptyState>
    </>
  );
}
