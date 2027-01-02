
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
  Wallet,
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
      { to: '/money', label: 'Money', icon: Wallet },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/year-tracker', label: 'Year Tracker', icon: Grid3x3 },
      { to: '/achievements', label: 'Achievements', icon: Trophy },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { signOut } = useAuth();

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#e6dfd3] bg-[#faf7f0] transition-[width] duration-300 ease-out lg:flex ${
        collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[#ece5d9] ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!collapsed ? (
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Custom Daily System Logo */}
            <img
              src="/favicon.png"
              alt="Daily System Logo"
              className="h-8 w-8 shrink-0 rounded-lg object-contain"
            />

            <span className="truncate font-serif text-base font-semibold tracking-tight text-[#2e241d]">
              Daily System
            </span>
          </div>
        ) : (
          /* Logo when sidebar is collapsed */
          <img
            src="/favicon.png"
            alt="Daily System Logo"
            title="Daily System"
            className="h-8 w-8 rounded-lg object-contain"
          />
        )}

        {!collapsed && (
          <button
            onClick={onToggle}
            className="rounded-lg border border-[#e6dfd3] bg-white/80 p-1.5 text-[#7c7063] transition hover:border-[#7c5c3e]/40 hover:text-[#2e241d]"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-3">
          <button
            onClick={onToggle}
            className="rounded-lg border border-[#e6dfd3] bg-white/80 p-1.5 text-[#7c7063] transition hover:border-[#7c5c3e]/40 hover:text-[#2e241d]"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Grouped Navigation */}
      <nav
        className={`flex-1 overflow-y-auto py-4 [scrollbar-color:#d6cfc2_transparent] [scrollbar-width:thin] ${
          collapsed ? 'space-y-3 px-2.5' : 'space-y-5 px-3'
        }`}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9c9082]">
                {group.title}
              </p>
            ) : (
              <div className="mx-auto my-1.5 h-px w-6 bg-[#ece5d9]" />
            )}

            {group.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#7c5c3e] text-[#faf7f0] shadow-sm'
                      : 'text-[#5e5246] hover:bg-[#f0e9dc] hover:text-[#2e241d]'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isActive
                          ? 'text-[#faf7f0]'
                          : 'text-[#8c8173] group-hover:text-[#2e241d]'
                      } ${!isActive ? 'group-hover:scale-105' : ''}`}
                    />

                    {!collapsed && (
                      <span className="truncate">{label}</span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Sign Out */}
      <div className="shrink-0 border-t border-[#ece5d9] p-3">
        <button
          onClick={signOut}
          title={collapsed ? 'Sign Out' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-[#7c7063] transition hover:bg-[#f6e4e1] hover:text-[#a93c2d] ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />

          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
