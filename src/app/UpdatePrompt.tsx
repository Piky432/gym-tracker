import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/Button';

/** Shows "update available" / "ready offline" banners for the service worker. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version every hour while the app stays open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh && !offlineReady) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-[max(env(safe-area-inset-top),0.5rem)] z-50 px-3">
      <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-surface-2 p-3 shadow-lg">
        <p className="flex-1 text-sm">
          {needRefresh ? 'A new version is available.' : 'Ready to work offline.'}
        </p>
        {needRefresh && (
          <Button size="sm" onClick={() => void updateServiceWorker(true)}>
            Update
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setNeedRefresh(false);
            setOfflineReady(false);
          }}
        >
          {needRefresh ? 'Later' : 'OK'}
        </Button>
      </div>
    </div>
  );
}
