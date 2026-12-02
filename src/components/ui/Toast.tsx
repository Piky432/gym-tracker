import { useCallback, useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Tone = 'success' | 'error' | 'info';
interface ToastMsg {
  id: number;
  text: string;
  tone: Tone;
}

/** Tiny local toast hook: `const { toast, toastView } = useToast()`. */
export function useToast(): { toast: (text: string, tone?: Tone) => void; toastView: ReactNode } {
  const [msgs, setMsgs] = useState<ToastMsg[]>([]);
  const toast = useCallback((text: string, tone: Tone = 'info') => {
    const id = Date.now() + Math.random();
    setMsgs((m) => [...m, { id, text, tone }]);
    setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), 3500);
  }, []);
  const toastView = (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4">
      {msgs.map((m) => (
        <div
          key={m.id}
          className={cn(
            'rounded-xl px-4 py-2 text-sm font-medium shadow-lg',
            m.tone === 'success' && 'bg-success text-accent-ink',
            m.tone === 'error' && 'bg-danger text-accent-ink',
            m.tone === 'info' && 'bg-surface-2 text-text border border-border',
          )}
        >
          {m.text}
        </div>
      ))}
    </div>
  );
  return { toast, toastView };
}
