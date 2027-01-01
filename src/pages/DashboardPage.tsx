import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Target, CheckCircle2, TrendingUp, ListTodo } from 'lucide-react';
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
    { label: 'Active Habits', value: habitCount, icon: Target, stagger: 'stagger-1' },
    { label: 'Completed Today', value: completedToday, icon: CheckCircle2, stagger: 'stagger-2' },
    { label: 'Daily Completion', value: `${dailyPct}%`, icon: TrendingUp, stagger: 'stagger-3' },
    { label: 'Open Tasks', value: openTasks, icon: ListTodo, stagger: 'stagger-4' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="animate-enter">
        <HeroBanner name="Sudhanshu" streak={0} dailyPct={dailyPct} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, stagger }) => (
          <div
            key={label}
            className={`glass-card-interactive animate-enter ${stagger} group rounded-2xl p-5`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-text-secondary">{label}</p>
              <div className="rounded-lg bg-accent/10 p-1.5 text-accent transition-transform duration-200 group-hover:scale-110">
                <Icon className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-text-primary">
              {value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}