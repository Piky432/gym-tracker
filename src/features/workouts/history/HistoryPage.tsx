import { BackLink } from '@/components/ui/BackLink';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/States';

export function HistoryPage() {
  return (
    <>
      <BackLink to="/workouts" label="Workouts" />
      <PageHeader title="History" />
      <EmptyState title="Coming in Phase 5" />
    </>
  );
}
