import { createContext, useContext } from 'react';
import type { Settings } from '@/data/types';

export const SettingsContext = createContext<Settings | null>(null);

/** Current app settings. Only usable below <SettingsProvider>, which waits for them to load. */
export function useSettings(): Settings {
  const s = useContext(SettingsContext);
  if (!s) throw new Error('useSettings must be used inside <SettingsProvider>');
  return s;
}
