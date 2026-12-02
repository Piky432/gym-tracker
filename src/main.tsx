import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { UpdatePrompt } from './app/UpdatePrompt';
import { SettingsProvider } from './hooks/SettingsProvider';
import './index.css';

// Ask the browser not to evict our IndexedDB data under storage pressure.
void navigator.storage?.persist?.().catch(() => undefined);

const root = document.getElementById('root');
if (!root) throw new Error('#root missing');

createRoot(root).render(
  <StrictMode>
    <SettingsProvider>
      <RouterProvider router={router} />
      <UpdatePrompt />
    </SettingsProvider>
  </StrictMode>,
);
