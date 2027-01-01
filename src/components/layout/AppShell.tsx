import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { format } from 'date-fns';
import { Sun, Moon, LayoutDashboard, CheckSquare, Grid3x3, ListTodo, Settings } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useTheme } from '@/context/ThemeContext';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex h-screen overflow-hidden bg-bg text-text-primary">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-bg-sidebar/80 px-4 backdrop-blur-md lg:px-6">
          <div className="text-xs font-medium text-text-secondary">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </div>
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-border bg-bg-card p-2 text-text-secondary transition hover:text-text-primary"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-24 lg:p-6 lg:pb-8">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-bg-sidebar/95 backdrop-blur-md lg:hidden">
          {[
            { to: '/', label: 'Home', icon: LayoutDashboard },
            { to: '/habits', label: 'Habits', icon: CheckSquare },
            { to: '/year-tracker', label: 'Year', icon: Grid3x3 },
            { to: '/tasks', label: 'Tasks', icon: ListTodo },
            { to: '/settings', label: 'Settings', icon: Settings },
          ].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] font-medium ${
                  isActive ? 'text-accent' : 'text-text-secondary'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}