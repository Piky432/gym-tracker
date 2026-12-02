import { Link } from 'react-router';
import { ChevronLeftIcon } from './Icons';

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="-ml-1 inline-flex h-9 items-center gap-1 text-sm text-muted hover:text-text">
      <ChevronLeftIcon width={18} height={18} />
      {label}
    </Link>
  );
}
