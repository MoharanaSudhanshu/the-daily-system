import { useState } from 'react';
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
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const QUICK_TABS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/habits', label: 'Habits', icon: CheckSquare },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/gallery', label: 'Photos', icon: Image },
];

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

export function MobileNav() {
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Fixed Bottom Navigation Bar (mobile only) */}
      <nav className="glass-surface fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-x-0 border-b-0 px-2 lg:hidden">
        {QUICK_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                isActive ? 'text-accent' : 'text-text-secondary'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          onClick={() => setOpen(true)}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-medium text-text-secondary transition hover:text-text-primary"
          aria-label="Open full menu"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Slide-Up Full Menu Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass-surface max-h-[82vh] overflow-y-auto rounded-t-3xl border-b-0 p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <span className="text-sm font-bold tracking-wider text-text-primary">
                DAILY SYSTEM
              </span>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg border border-border bg-bg-card/80 p-1.5 text-text-secondary"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-widest text-text-secondary/70">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map(({ to, label, icon: Icon, end }) => (
                      <NavLink
                        key={to}
                        to={to}
                        end={end}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                            isActive
                              ? 'border-accent/40 bg-accent/15 text-accent'
                              : 'border-border bg-bg-card/60 text-text-primary'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-red-600"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </>
  );
}