import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  ListTodo,
  Clock,
  Timer,
  Target,
  BookOpen,
  PenLine,
  Image,
  Dumbbell,
  Droplets,
  Moon,
  BarChart3,
  Grid3x3,
  Trophy,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    title: 'Productivity',
    items: [
      { to: '/habits', label: 'Habits', icon: CheckSquare },
      { to: '/tasks', label: 'Tasks', icon: ListTodo },
      { to: '/routines', label: 'Daily Routine', icon: Clock },
      { to: '/focus', label: 'Focus Timer', icon: Timer },
    ],
  },
  {
    title: 'Personal Growth',
    items: [
      { to: '/goals', label: 'Goals', icon: Target },
      { to: '/study', label: 'Study Tracker', icon: BookOpen },
      { to: '/journal', label: 'Journal', icon: PenLine },
      { to: '/gallery', label: 'Daily Photos', icon: Image },
    ],
  },
  {
    title: 'Health',
    items: [
      { to: '/fitness', label: 'Fitness', icon: Dumbbell },
      { to: '/water', label: 'Water', icon: Droplets },
      { to: '/sleep', label: 'Sleep', icon: Moon },
    ],
  },
  {
    title: 'Insights',
    items: [
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/year-tracker', label: 'Year Tracker', icon: Grid3x3 },
      { to: '/achievements', label: 'Achievements', icon: Trophy },
    ],
  },
  {
    title: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { signOut } = useAuth();

  return (
    <aside
      className={`glass-surface hidden h-screen shrink-0 flex-col border-y-0 border-l-0 transition-all duration-300 lg:flex ${
        collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        {!collapsed && (
          <span className="text-sm font-bold tracking-wider text-text-primary">
            DAILY SYSTEM
          </span>
        )}
        <button
          onClick={onToggle}
          className="rounded-lg border border-border bg-bg-card/80 p-1.5 text-text-secondary transition hover:border-accent/40 hover:text-text-primary"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-text-secondary/70">
                {group.title}
              </p>
            )}
            {group.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-accent/15 text-accent shadow-sm'
                      : 'text-text-secondary hover:bg-black/5 hover:text-text-primary dark:hover:bg-white/5'
                  } ${collapsed ? 'justify-center' : ''}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Sign Out */}
      <div className="shrink-0 border-t border-border p-3">
        <button
          onClick={signOut}
          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-text-secondary transition hover:bg-red-500/10 hover:text-red-600 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}