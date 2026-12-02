import { PageHeader } from '@/components/ui/PageHeader';
import { PreferencesCard } from './PreferencesCard';
import { RestTimerCard } from './RestTimerCard';
import { DataCard } from './DataCard';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex flex-col gap-4">
        <PreferencesCard />
        <RestTimerCard />
        <DataCard />
        <p className="pt-2 text-center text-xs text-muted">
          All data is stored only on this device. Export a backup regularly.
        </p>
      </div>
    </>
  );
}
