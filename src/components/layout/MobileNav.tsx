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
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export function MobileNav() {
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  // Lock background scroll & support Escape key while drawer is open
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
      {/* Fixed Bottom Navigation Bar (mobile only) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-[#e6dfd3] bg-[#faf7f0]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(46,36,29,0.08)] dark:border-white/10 dark:bg-[#141916]/95 lg:hidden"
      >
        {QUICK_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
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

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="Open full menu"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
            open
              ? 'bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]'
              : 'text-[#7c7063] hover:text-[#2e241d] dark:text-[#a69e92]'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Slide-Up Full Menu Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-[#2e241d]/35 lg:hidden"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
        >
          <div
            className="animate-enter max-h-[82vh] overflow-y-auto rounded-t-[28px] border-t border-[#e6dfd3] bg-[#faf7f0] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:border-white/10 dark:bg-[#141916]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle Pill */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d8cfc2] dark:bg-white/20" />

            {/* Drawer Header */}
            <div className="mb-4 flex items-center justify-between border-b border-[#e6dfd3] pb-3 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#7c5c3e] font-serif text-sm font-semibold text-white">
                  D
                </span>
                <span className="font-serif text-base font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
                  Daily System
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-[#e6dfd3] bg-white p-1.5 text-[#7c7063] transition hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Grouped Links */}
            <div className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-widest text-[#9e9488]">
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
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200/80 bg-red-50 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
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