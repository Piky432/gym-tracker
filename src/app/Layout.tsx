import { Outlet } from 'react-router';
import { BottomTabBar } from './BottomTabBar';

export function Layout() {
  return (
    <div className="min-h-full">
      <main className="mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
