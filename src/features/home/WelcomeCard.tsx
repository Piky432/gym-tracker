import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';

const STEPS = [
  { to: '/weight', label: 'Log your weight', sub: 'Each morning, for a reliable weekly trend' },
  { to: '/nutrition', label: 'Set up your profile', sub: 'Get calorie and macro targets' },
  { to: '/workouts/splits', label: 'Create a training split', sub: 'PPL, Upper/Lower or your own' },
];

export function WelcomeCard() {
  return (
    <Card className="border-accent/40 bg-accent/5">
      <h2 className="text-lg font-bold">Welcome 👋</h2>
      <p className="mb-3 text-sm text-muted">Three quick steps to get going. Everything stays on this device.</p>
      <ol className="flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <li key={s.to}>
            <Link to={s.to} className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-ink">{i + 1}</span>
              <span>
                <span className="block font-medium">{s.label}</span>
                <span className="block text-xs text-muted">{s.sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
