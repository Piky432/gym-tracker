import type { ReactNode } from 'react';
import { repos } from '@/data';
import { useLive } from './useLive';
import { SettingsContext } from './settingsContext';
import { ErrorState, LoadingState } from '@/components/ui/States';

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { data, error } = useLive(() => repos.settings.watch(), []);
  if (error) return <ErrorState message="Couldn't open the local database. Is private browsing on?" />;
  if (!data) return <LoadingState />;
  return <SettingsContext.Provider value={data}>{children}</SettingsContext.Provider>;
}
