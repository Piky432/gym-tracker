import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Button } from '@/components/ui/Button';

/** Shown when a screen crashes or fails to load (e.g. offline before it was cached). */
export function RouteError() {
  const error = useRouteError();
  console.error(error);
  const chunkFailed = error instanceof Error && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message);
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : chunkFailed
      ? "This screen couldn't load. You may be offline and it hasn't been cached yet, or the app was just updated."
      : 'Something went wrong on this screen. Your data is safe — it is stored on this device.';

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 pt-16 text-center">
      <p className="text-4xl" aria-hidden>
        😵
      </p>
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="text-sm text-muted">{message}</p>
      <div className="flex gap-2">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Link to="/">
          <Button variant="secondary">Go home</Button>
        </Link>
      </div>
      {error instanceof Error && !chunkFailed && (
        <details className="w-full text-left text-xs text-muted">
          <summary>Details</summary>
          <pre className="mt-2 overflow-auto whitespace-pre-wrap">{error.message}</pre>
        </details>
      )}
    </div>
  );
}
