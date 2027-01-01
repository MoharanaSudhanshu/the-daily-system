import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowRight, Flame, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { HeroBanner } from '@/components/dashboard/HeroBanner';

export function DashboardPage() {
  const { user } = useAuth();
  const [habitCount, setHabitCount] = useState(0);
  const [completedToday, setCompletedToday] = useState(0);
  const [openTasks, setOpenTasks] = useState(0);

  useEffect(() => {
    if (!user) return;
    const today = format(new Date(), 'yyyy-MM-dd');

    Promise.all([
      supabase
        .from('habits')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active'),
      supabase
        .from('habit_logs')
        .select('id', { count: 'exact', head: true })
        .eq('log_date', today)
        .eq('status', 'completed'),
      supabase
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('is_completed', false),
    ]).then(([habitsRes, logsRes, tasksRes]) => {
      setHabitCount(habitsRes.count ?? 0);
      setCompletedToday(logsRes.count ?? 0);
      setOpenTasks(tasksRes.count ?? 0);
    });
  }, [user]);

  const dailyPct = habitCount > 0 ? Math.round((completedToday / habitCount) * 100) : 0;

  const stats = [
    {
      label: 'Active Habits',
      value: habitCount,
      sticker: '🎯',
      badge: 'Daily Core',
      tint: 'from-emerald-400/25 via-emerald-200/10 to-transparent',
      pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      stagger: 'stagger-1',
    },
    {
      label: 'Completed Today',
      value: completedToday,
      sticker: '✅',
      badge: 'Momentum',
      tint: 'from-sky-400/25 via-sky-200/10 to-transparent',
      pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
      stagger: 'stagger-2',
    },
    {
      label: 'Daily Completion',
      value: `${dailyPct}%`,
      sticker: '⚡',
      badge: 'Energy',
      tint: 'from-violet-400/25 via-violet-200/10 to-transparent',
      pill: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
      stagger: 'stagger-3',
    },
    {
      label: 'Open Tasks',
      value: openTasks,
      sticker: '📝',
      badge: 'Queue',
      tint: 'from-amber-400/25 via-amber-200/10 to-transparent',
      pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      stagger: 'stagger-4',
    },
  ];

  const quickActions = [
    { to: '/habits', title: 'Check Habits', desc: 'Keep the streak alive', sticker: '🔥', color: 'hover:border-emerald-400/50' },
    { to: '/tasks', title: 'Clear Tasks', desc: `${openTasks} open right now`, sticker: '📌', color: 'hover:border-amber-400/50' },
    { to: '/focus', title: 'Focus Session', desc: 'Start a deep work timer', sticker: '⏱️', color: 'hover:border-violet-400/50' },
    { to: '/water', title: 'Log Water', desc: 'Stay hydrated today', sticker: '💧', color: 'hover:border-sky-400/50' },
    { to: '/journal', title: 'Quick Journal', desc: 'Capture your thoughts', sticker: '📓', color: 'hover:border-rose-400/50' },
  ];

  return (
    <div className="relative mx-auto max-w-6xl space-y-6">
      {/* Ambient Hero + Floating Stickers */}
      <div className="animate-enter relative">
        <div className="pointer-events-none absolute -right-2 -top-3 z-10 hidden select-none text-3xl drop-shadow-md sm:block animate-float">
          ✨
        </div>
        <div className="pointer-events-none absolute -left-2 bottom-2 z-10 hidden select-none text-2xl drop-shadow-md sm:block animate-float-slow">
          🚀
        </div>
        <HeroBanner name="Sudhanshu" streak={0} dailyPct={dailyPct} />
      </div>

      {/* Vibrant Glass KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, sticker, badge, tint, pill, stagger }) => (
          <div
            key={label}
            className={`glass-card-interactive animate-enter ${stagger} group relative overflow-hidden rounded-3xl p-5`}
          >
            <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tint}`} />
            <div className="relative flex items-start justify-between">
              <div>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${pill}`}>
                  {badge}
                </span>
                <p className="mt-2.5 text-xs font-medium text-text-secondary">{label}</p>
              </div>
              <span className="select-none text-2xl transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12">
                {sticker}
              </span>
            </div>
            <p className="relative mt-3 text-3xl font-bold tracking-tight text-text-primary">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Daily Progress + Motivation Bar */}
      <div className="glass-surface animate-enter stagger-3 rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-text-primary">Today&apos;s Momentum</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            {dailyPct}% Done
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-500 transition-all duration-700 ease-out"
            style={{ width: `${Math.max(dailyPct, 4)}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-text-secondary">
          {dailyPct === 0
            ? '🌱 Small wins compound. Knock out your first habit to light up today’s bar.'
            : dailyPct < 100
              ? '💪 Great pace! Keep checking off habits to reach 100%.'
              : '🏆 Flawless day! Everything on your daily list is complete.'}
        </p>
      </div>

      {/* Quick Actions Grid */}
      <div className="animate-enter stagger-4 space-y-3">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Quick Launch
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`glass-card-interactive group flex flex-col justify-between rounded-2xl p-4 ${item.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
                  {item.sticker}
                </span>
                <ArrowRight className="h-4 w-4 text-text-secondary opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100" />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-text-primary">{item.title}</p>
                <p className="text-[11px] text-text-secondary">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}