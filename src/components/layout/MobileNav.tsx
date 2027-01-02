
import { useEffect, useState } from 'react';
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
  Wallet,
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
      { to: '/money', label: 'Money Tracker', icon: Wallet },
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
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function MobileNav() {
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  // Lock background scroll and support Escape key
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[68px] items-center justify-around border-t border-[#e6dfd3] bg-[#faf7f0]/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(46,36,29,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#141916]/95 lg:hidden"
      >
        {QUICK_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-[10px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]'
                  : 'text-[#7c7063] hover:text-[#2e241d] dark:text-[#a69e92]'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}

        {/* More Menu Button */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="Open full menu"
          className={`flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-[10px] font-medium transition-all duration-200 ${
            open
              ? 'bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]'
              : 'text-[#7c7063] hover:text-[#2e241d] dark:text-[#a69e92]'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Full Navigation Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-[#2e241d]/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
        >
          <div
            className="animate-enter max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t border-[#e6dfd3] bg-[#faf7f0] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:border-white/10 dark:bg-[#141916]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#d8cfc2] dark:bg-white/20" />

            {/* Drawer Header with Custom Logo */}
            <div className="mb-5 flex items-center justify-between border-b border-[#e6dfd3] pb-4 dark:border-white/10">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src="/favicon.png"
                  alt="Daily System Logo"
                  className="h-10 w-10 shrink-0 rounded-xl object-contain"
                />

                <div className="min-w-0">
                  <h2 className="truncate font-serif text-lg font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
                    Daily System
                  </h2>
                  <p className="text-[10px] font-medium tracking-wide text-[#9c9082]">
                    DISCIPLINE. CONSISTENCY. GROWTH.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-[#e6dfd3] bg-white p-2 text-[#7c7063] transition hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Navigation Groups */}
            <div className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9e9488]">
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
                          `flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-200 ${
                            isActive
                              ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                              : 'border-[#e6dfd3] bg-white/80 text-[#2e241d] hover:border-[#c9bcaa] hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-[#f5f2eb]'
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

            {/* Sign Out */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="mt-6 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-red-200/80 bg-red-50 py-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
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
