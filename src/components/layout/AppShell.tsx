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
    <div className="flex h-screen overflow-hidden text-text-primary">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="glass-surface sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-x-0 border-t-0 px-4 lg:px-6">
          <div className="text-xs font-medium tracking-wide text-text-secondary">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </div>
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-border bg-bg-card p-2 text-text-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:text-text-primary active:scale-95"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-24 lg:p-6 lg:pb-8">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="glass-surface fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-x-0 border-b-0 lg:hidden">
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
                `flex flex-col items-center gap-0.5 text-[10px] font-medium transition-all duration-200 ${
                  isActive ? 'scale-105 text-accent' : 'text-text-secondary hover:text-text-primary'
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