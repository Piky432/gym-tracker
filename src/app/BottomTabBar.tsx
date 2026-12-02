import { NavLink } from 'react-router';
import type { ComponentType, SVGProps } from 'react';
import { AppleIcon, DumbbellIcon, GearIcon, HomeIcon, ScaleIcon } from '@/components/ui/Icons';
import { cn } from '@/utils/cn';

const TABS: { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { to: '/', label: 'Home', Icon: HomeIcon },
  { to: '/workouts', label: 'Workouts', Icon: DumbbellIcon },
  { to: '/nutrition', label: 'Nutrition', Icon: AppleIcon },
  { to: '/weight', label: 'Weight', Icon: ScaleIcon },
  { to: '/settings', label: 'Settings', Icon: GearIcon },
];

export function BottomTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-muted hover:text-text',
                )
              }
            >
              <Icon width={22} height={22} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
