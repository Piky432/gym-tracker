import { createHashRouter } from 'react-router';
import { Layout } from './Layout';
import { HomePage } from '@/features/home/HomePage';
import { WorkoutsPage } from '@/features/workouts/WorkoutsPage';
import { NutritionPage } from '@/features/nutrition/NutritionPage';
import { WeightPage } from '@/features/weight/WeightPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { NotFoundPage } from './NotFoundPage';

// Hash routing works on any static host and inside an installed PWA without server rewrites.
export const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'workouts', element: <WorkoutsPage /> },
      { path: 'nutrition', element: <NutritionPage /> },
      { path: 'weight', element: <WeightPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
