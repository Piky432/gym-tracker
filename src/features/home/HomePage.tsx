import { format } from 'date-fns';
import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { WeightLogForm } from '@/features/weight/WeightLogForm';
import { useProfile, useSplits, useWeights } from '@/hooks/data';
import { useSettings } from '@/hooks/settingsContext';
import { todayISO } from '@/lib/dates';
import { formatWeight } from '@/lib/units';
import { TodayWorkoutCard } from './TodayWorkoutCard';
import { TargetsCard } from './TargetsCard';
import { WeekAtAGlance } from './WeekAtAGlance';
import { WelcomeCard } from './WelcomeCard';

export function HomePage() {
  const { toast, toastView } = useToast();
  const { units } = useSettings();
  const { data: weights } = useWeights();
  const { data: splits } = useSplits();
  const { data: profile } = useProfile();
  const today = todayISO();
  const loggedToday = weights?.find((w) => w.date === today);
  const isNew = weights?.length === 0 && splits?.length === 0 && profile === null;

  return (
    <>
      <PageHeader title="Today" subtitle={format(new Date(), 'EEEE, MMMM d')} />
      <div className="flex flex-col gap-4">
        {isNew && <WelcomeCard />}
        <TodayWorkoutCard />
        <Card>
          <CardTitle
            action={
              <Link to="/weight" className="text-xs text-muted underline">
                Trend
              </Link>
            }
          >
            Log weight
          </CardTitle>
          {loggedToday && (
            <p className="mb-2 text-sm text-success">
              ✓ Logged today: {formatWeight(loggedToday.weightKg, units)}
            </p>
          )}
          <WeightLogForm compact onSaved={(m) => toast(m, 'success')} />
        </Card>
        <TargetsCard />
        <WeekAtAGlance />
      </div>
      {toastView}
    </>
  );
}
