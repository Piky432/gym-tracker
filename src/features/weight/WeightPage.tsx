import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { ScaleIcon } from '@/components/ui/Icons';
import { useProfile, useWeights } from '@/hooks/data';
import { EntryList } from './EntryList';
import { WeeklyTable } from './WeeklyTable';
import { WeightCharts } from './WeightCharts';
import { WeightLogForm } from './WeightLogForm';
import { WeightSummary } from './WeightSummary';
import { GoalRateComparison } from './GoalRateComparison';

export function WeightPage() {
  const { data: entries, error } = useWeights();
  const { data: profile } = useProfile();
  const { toast, toastView } = useToast();
  const goal = profile?.goal;

  return (
    <>
      <PageHeader title="Weight" />
      <div className="flex flex-col gap-4">
        <Card>
          <WeightLogForm onSaved={(m) => toast(m, 'success')} />
        </Card>
        {error ? (
          <ErrorState message="Couldn't load weigh-ins." />
        ) : !entries ? (
          <LoadingState />
        ) : entries.length === 0 ? (
          <EmptyState title="No weigh-ins yet" icon={<ScaleIcon width={32} height={32} />}>
            Weigh yourself in the morning, after the bathroom and before eating, for the most consistent trend.
          </EmptyState>
        ) : (
          <>
            <WeightSummary entries={entries} goal={goal} footer={<GoalRateComparison entries={entries} />} />
            <WeightCharts entries={entries} />
            <WeeklyTable entries={entries} goal={goal} />
            <EntryList entries={entries} />
          </>
        )}
      </div>
      {toastView}
    </>
  );
}
