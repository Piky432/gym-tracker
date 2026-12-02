import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/States';

export function HomePage() {
  return (
    <>
      <PageHeader title="Home" />
      <EmptyState title="Coming soon">Today at a glance arrives in Phase 6 (dashboard).</EmptyState>
    </>
  );
}
