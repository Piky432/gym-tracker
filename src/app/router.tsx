import { createHashRouter, type RouteObject } from 'react-router';
import type { ComponentType } from 'react';
import { Layout } from './Layout';
import { HomePage } from '@/features/home/HomePage';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

/**
 * Route-level code splitting: each screen (and heavy deps like Recharts) loads on first visit.
 * Home stays in the main bundle so the app opens instantly.
 */
const lazy =
  <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K): RouteObject['lazy'] =>
  async () => ({ Component: (await load())[name] });

// Hash routing works on any static host and inside an installed PWA without server rewrites.
export const router = createHashRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'workouts', lazy: lazy(() => import('@/features/workouts/WorkoutsPage'), 'WorkoutsPage') },
          { path: 'workouts/log', lazy: lazy(() => import('@/features/workouts/log/LogWorkoutPage'), 'LogWorkoutPage') },
          { path: 'workouts/splits', lazy: lazy(() => import('@/features/workouts/splits/SplitsPage'), 'SplitsPage') },
          { path: 'workouts/splits/:splitId', lazy: lazy(() => import('@/features/workouts/splits/SplitEditorPage'), 'SplitEditorPage') },
          { path: 'workouts/exercises', lazy: lazy(() => import('@/features/workouts/exercises/ExerciseLibraryPage'), 'ExerciseLibraryPage') },
          { path: 'workouts/exercises/:exerciseId', lazy: lazy(() => import('@/features/workouts/exercises/ExerciseProgressPage'), 'ExerciseProgressPage') },
          { path: 'workouts/history', lazy: lazy(() => import('@/features/workouts/history/HistoryPage'), 'HistoryPage') },
          { path: 'workouts/history/:workoutId', lazy: lazy(() => import('@/features/workouts/history/WorkoutDetailPage'), 'WorkoutDetailPage') },
          { path: 'workouts/history/:workoutId/edit', lazy: lazy(() => import('@/features/workouts/history/EditWorkoutPage'), 'EditWorkoutPage') },
          { path: 'nutrition', lazy: lazy(() => import('@/features/nutrition/NutritionPage'), 'NutritionPage') },
          { path: 'weight', lazy: lazy(() => import('@/features/weight/WeightPage'), 'WeightPage') },
          { path: 'settings', lazy: lazy(() => import('@/features/settings/SettingsPage'), 'SettingsPage') },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
