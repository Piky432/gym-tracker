import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/States';

export function WorkoutsPage() {
  return (
    <>
      <PageHeader title="Workouts" />
      <EmptyState title="Coming soon">Splits, logging and history arrive in Phases 4–5.</EmptyState>
    </>
  );
}
