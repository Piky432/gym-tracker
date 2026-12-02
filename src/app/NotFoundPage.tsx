import { Link } from 'react-router';
import { EmptyState } from '@/components/ui/States';

export function NotFoundPage() {
  return (
    <div className="pt-10">
      <EmptyState title="Page not found">
        <Link to="/" className="text-accent underline">
          Go home
        </Link>
      </EmptyState>
    </div>
  );
}
