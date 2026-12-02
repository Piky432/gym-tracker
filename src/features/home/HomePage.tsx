import { Card, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { WeightLogForm } from '@/features/weight/WeightLogForm';
import { format } from 'date-fns';

export function HomePage() {
  const { toast, toastView } = useToast();
  return (
    <>
      <PageHeader title="Today" subtitle={format(new Date(), 'EEEE, MMMM d')} />
      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle>Log weight</CardTitle>
          <WeightLogForm compact onSaved={(m) => toast(m, 'success')} />
        </Card>
      </div>
      {toastView}
    </>
  );
}
