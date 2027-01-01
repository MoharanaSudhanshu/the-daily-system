import { useEffect, useState } from 'react';
import { format } from 'date-fns';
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <HeroBanner name="Sudhanshu" streak={0} dailyPct={dailyPct} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Habits', value: habitCount },
          { label: 'Completed Today', value: completedToday },
          { label: 'Daily Completion', value: `${dailyPct}%` },
          { label: 'Open Tasks', value: openTasks },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border bg-bg-card p-5 transition hover:border-accent/40"
          >
            <p className="text-xs font-medium text-text-secondary">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}