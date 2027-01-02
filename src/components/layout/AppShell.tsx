import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { Sun, Moon, Timer, Calendar } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { useTheme } from '@/context/ThemeContext';

const SIDEBAR_STORAGE_KEY = 'daily_system_sidebar_collapsed';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/dashboard': 'Dashboard',
  '/habits': 'Habits',
  '/year': 'Year Tracker',
  '/calendar': 'Calendar',
  '/routine': 'Routine',
  '/tasks': 'Tasks',
  '/goals': 'Goals',
  '/fitness': 'Fitness',
  '/water': 'Water',
  '/sleep': 'Sleep',
  '/study': 'Study',
  '/focus': 'Focus Timer',
  '/journal': 'Journal',
  '/analytics': 'Analytics',
  '/achievements': 'Achievements',
  '/gallery': 'Gallery',
  '/money': 'Money Tracker',
  '/settings': 'Settings',
};

export function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage errors
    }
  }, [collapsed]);

  // Reset main scroll position on route navigation
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  const pageTitle = useMemo(() => {
    return ROUTE_TITLES[location.pathname] ?? 'The Daily System';
  }, [location.pathname]);

  const todayFormatted = useMemo(() => format(new Date(), 'EEEE, MMMM d, yyyy'), []);
  const isFocusRoute = location.pathname === '/focus';

  return (
    <div className="flex h-screen overflow-hidden text-[#2e241d] dark:text-[#f5f2eb]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#e6dfd3] bg-[#faf7f0]/85 px-4 backdrop-blur-md transition-colors dark:border-white/10 dark:bg-[#111613]/85 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate font-serif text-lg font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
              {pageTitle}
            </span>
            <span className="hidden h-3.5 w-px bg-[#dfd8cb] dark:bg-white/15 sm:inline-block" />
            <span className="hidden items-center gap-1.5 text-xs font-medium tracking-wide text-[#7c7063] dark:text-[#a69e92] sm:inline-flex">
              <Calendar className="h-3.5 w-3.5 text-[#9e9488]" />
              {todayFormatted}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!isFocusRoute && (
              <Link
                to="/focus"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#7c5c3e] shadow-sm transition hover:border-[#7c5c3e] hover:bg-[#efe5d8]/70 dark:border-white/10 dark:bg-white/5 dark:text-[#d8c3ab]"
                aria-label="Open Focus Timer"
              >
                <Timer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Focus</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dfd8cb] bg-white/80 text-[#5e5246] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7c5c3e] hover:text-[#2e241d] active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8] dark:hover:text-[#f5f2eb]"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#d8c3ab]" />
              ) : (
                <Moon className="h-4 w-4 text-[#7c5c3e]" />
              )}
            </button>
          </div>
        </header>

        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto p-4 pb-24 lg:p-6 lg:pb-8"
        >
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation + Slide-Up Full Menu */}
        <MobileNav />
      </div>
    </div>
  );
}