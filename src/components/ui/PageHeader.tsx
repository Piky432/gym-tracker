import { useEffect, type ReactNode } from 'react';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  // Screen readers announce the document title on navigation, so keep it in sync with the screen.
  useEffect(() => {
    document.title = title === 'Today' ? 'Gym Tracker' : `${title} · Gym Tracker`;
  }, [title]);

  return (
    <header className="flex items-end justify-between gap-3 pb-4 pt-2">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
