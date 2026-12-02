import { createHashRouter } from 'react-router';
import { Layout } from './Layout';
import { HomePage } from '@/features/home/HomePage';
import { WorkoutsPage } from '@/features/workouts/WorkoutsPage';
import { NutritionPage } from '@/features/nutrition/NutritionPage';
import { WeightPage } from '@/features/weight/WeightPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { NotFoundPage } from './NotFoundPage';
import { LogWorkoutPage } from '@/features/workouts/log/LogWorkoutPage';
import { SplitsPage } from '@/features/workouts/splits/SplitsPage';
import { SplitEditorPage } from '@/features/workouts/splits/SplitEditorPage';
import { ExerciseLibraryPage } from '@/features/workouts/exercises/ExerciseLibraryPage';
import { ExerciseProgressPage } from '@/features/workouts/exercises/ExerciseProgressPage';
import { HistoryPage } from '@/features/workouts/history/HistoryPage';
import { WorkoutDetailPage } from '@/features/workouts/history/WorkoutDetailPage';
import { EditWorkoutPage } from '@/features/workouts/history/EditWorkoutPage';

// Hash routing works on any static host and inside an installed PWA without server rewrites.
export const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'workouts', element: <WorkoutsPage /> },
      { path: 'workouts/log', element: <LogWorkoutPage /> },
      { path: 'workouts/splits', element: <SplitsPage /> },
      { path: 'workouts/splits/:splitId', element: <SplitEditorPage /> },
      { path: 'workouts/exercises', element: <ExerciseLibraryPage /> },
      { path: 'workouts/exercises/:exerciseId', element: <ExerciseProgressPage /> },
      { path: 'workouts/history', element: <HistoryPage /> },
      { path: 'workouts/history/:workoutId', element: <WorkoutDetailPage /> },
      { path: 'workouts/history/:workoutId/edit', element: <EditWorkoutPage /> },
      { path: 'nutrition', element: <NutritionPage /> },
      { path: 'weight', element: <WeightPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
