import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Grid3x3,
  Calendar,
  Clock,
  ListTodo,
  Target,
  Dumbbell,
  Droplets,
  Moon,
  BookOpen,
  Timer,
  PenLine,
  BarChart3,
  Trophy,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/habits', label: 'Habits', icon: CheckSquare },
  { to: '/year-tracker', label: 'Year Tracker', icon: Grid3x3 },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/routines', label: 'Daily Routine', icon: Clock },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/fitness', label: 'Fitness', icon: Dumbbell },
  { to: '/water', label: 'Water', icon: Droplets },
  { to: '/sleep', label: 'Sleep', icon: Moon },
  { to: '/study', label: 'Study Tracker', icon: BookOpen },
  { to: '/focus', label: 'Focus Timer', icon: Timer },
  { to: '/journal', label: 'Journal', icon: PenLine },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { signOut } = useAuth();

  return (
    <aside
      className={cn(
        'hidden h-screen shrink-0 flex-col border-r border-border bg-bg-sidebar transition-all duration-200 lg:flex',
        collapsed ? 'w-[72px]' : 'w-60'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        {!collapsed && (
          <span className="text-sm font-semibold tracking-wider text-text-primary">
            DAILY SYSTEM
          </span>
        )}
        <button
          onClick={onToggle}
          className="rounded-lg p-1.5 text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-accent/15 text-accent'
                  : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-2.5">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}