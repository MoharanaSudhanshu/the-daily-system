import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, subDays, addDays } from 'date-fns';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { HeroBanner } from '@/components/dashboard/HeroBanner';

interface TaskRow {
  id: string;
  title: string;
  is_completed: boolean;
  due_date?: string | null;
  priority?: string | null;
}

interface EventRow {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  is_all_day?: boolean;
  category?: string;
}

interface DeadlineItem {
  id: string;
  title: string;
  event_date: string;
  category?: string;
}

interface WeekPoint {
  day: string;
  completed: number;
}

const NON_DEADLINE_CATEGORIES = new Set(['festival', 'holiday', 'birthday']);

export function DashboardPage() {
  const { user } = useAuth();
  const [habitCount, setHabitCount] = useState(0);
  const [completedHabits, setCompletedHabits] = useState(0);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [todayEvents, setTodayEvents] = useState<EventRow[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<DeadlineItem[]>([]);
  const [weeklyData, setWeeklyData] = useState<WeekPoint[]>([]);

  useEffect(() => {
    if (!user) return;
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const weekAgoStr = format(subDays(today, 6), 'yyyy-MM-dd');
    const nextTwoWeeksStr = format(addDays(today, 14), 'yyyy-MM-dd');

    Promise.all([
      supabase.from('habits').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      supabase
        .from('habit_logs')
        .select('id, log_date', { count: 'exact' })
        .gte('log_date', weekAgoStr)
        .lte('log_date', todayStr)
        .eq('status', 'completed'),
      supabase
        .from('tasks')
        .select('id, title, is_completed, due_date, priority')
        .order('is_completed', { ascending: true })
        .limit(20),
      supabase
        .from('events')
        .select('id, title, event_date, start_time, is_all_day, category')
        .gte('event_date', todayStr)
        .lte('event_date', nextTwoWeeksStr)
        .order('event_date', { ascending: true }),
    ]).then(([habitsRes, logsRes, tasksRes, eventsRes]) => {
      setHabitCount(habitsRes.count ?? 0);

      const allLogs = (logsRes.data ?? []) as { id: string; log_date: string }[];
      setCompletedHabits(allLogs.filter((l) => l.log_date === todayStr).length);

      const weekPoints: WeekPoint[] = Array.from({ length: 7 }, (_, i) => {
        const d = subDays(today, 6 - i);
        const key = format(d, 'yyyy-MM-dd');
        return {
          day: format(d, 'EEE'),
          completed: allLogs.filter((l) => l.log_date === key).length,
        };
      });
      setWeeklyData(weekPoints);

      const taskList = (tasksRes.data ?? []) as TaskRow[];
      setTasks(taskList);

      const evList = (eventsRes.data ?? []) as EventRow[];
      setTodayEvents(evList.filter((e) => e.event_date === todayStr));

      const eventDeadlines: DeadlineItem[] = evList
        .filter(
          (e) =>
            e.event_date > todayStr &&
            !NON_DEADLINE_CATEGORIES.has((e.category ?? 'personal').toLowerCase())
        )
        .map((e) => ({
          id: `ev-${e.id}`,
          title: e.title,
          event_date: e.event_date,
          category: e.category ?? 'event',
        }));

      const taskDeadlines: DeadlineItem[] = taskList
        .filter((t) => !t.is_completed && t.due_date && t.due_date >= todayStr)
        .map((t) => ({
          id: `task-${t.id}`,
          title: t.title,
          event_date: t.due_date as string,
          category: 'task',
        }));

      const merged = [...eventDeadlines, ...taskDeadlines]
        .sort((a, b) => a.event_date.localeCompare(b.event_date))
        .slice(0, 5);

      setUpcomingDeadlines(merged);
    });
  }, [user]);

  const openTasks = tasks.filter((t) => !t.is_completed);
  const completedTasksCount = tasks.filter((t) => t.is_completed).length;
  const totalTasks = tasks.length;
  const habitPct = habitCount > 0 ? Math.round((completedHabits / habitCount) * 100) : 0;
  const taskPct = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  const topThreePriorities = openTasks.slice(0, 3);
  const nextBestAction =
    completedHabits < habitCount
      ? {
          title: `Complete ${habitCount - completedHabits} remaining habit${habitCount - completedHabits === 1 ? '' : 's'}`,
          desc: `${completedHabits} of ${habitCount} scheduled habits completed today.`,
          to: '/habits',
          cta: 'Go to Habits',
          sticker: '🔥',
        }
      : openTasks.length > 0
        ? {
            title: openTasks[0].title,
            desc: `${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} left in your queue.`,
            to: '/tasks',
            cta: 'Open Tasks',
            sticker: '🎯',
          }
        : {
            title: 'Start a Deep Work Focus Session',
            desc: 'All scheduled habits and open tasks are cleared for today.',
            to: '/focus',
            cta: 'Start Focus',
            sticker: '⚡',
          };

  const quickActions = [
    { to: '/habits', title: 'Check Habits', desc: `${completedHabits}/${habitCount} done`, sticker: '🔥' },
    { to: '/tasks', title: 'Clear Tasks', desc: `${openTasks.length} open`, sticker: '📌' },
    { to: '/focus', title: 'Focus Session', desc: 'Deep work timer', sticker: '⏱️' },
    { to: '/water', title: 'Log Water', desc: 'Stay hydrated', sticker: '💧' },
    { to: '/journal', title: 'Quick Journal', desc: 'Capture thoughts', sticker: '📓' },
  ];

  const formatDisplayDate = (dateStr: string) =>
    format(new Date(`${dateStr}T00:00:00`), 'MMM d, yyyy');

  return (
    <div className="relative mx-auto max-w-6xl space-y-6 pb-8">
      {/* 1. Greeting & Today's Date */}
      <div className="animate-enter relative">
        <HeroBanner
          name="Sudhanshu"
          streak={0}
          dailyPct={habitPct}
          completedHabits={completedHabits}
          totalHabits={habitCount}
          openTasksCount={openTasks.length}
        />
      </div>

      {/* 2. Next Best Action + Top Three Priorities */}
      <div className="animate-enter stagger-1 grid gap-4 lg:grid-cols-5">
        <div className="glass-card-interactive relative flex flex-col justify-between overflow-hidden rounded-3xl p-5 lg:col-span-2">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/15 via-transparent to-sky-500/10" />
          <div className="relative">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <Zap className="h-3 w-3" />
              Next Best Action
            </span>
            <div className="mt-3 flex items-start gap-3">
              <span className="text-2xl">{nextBestAction.sticker}</span>
              <div>
                <h2 className="text-base font-bold text-text-primary">{nextBestAction.title}</h2>
                <p className="mt-1 text-xs text-text-secondary">{nextBestAction.desc}</p>
              </div>
            </div>
          </div>
          <Link
            to={nextBestAction.to}
            className="relative mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            {nextBestAction.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="glass-surface rounded-3xl p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <Target className="h-4 w-4 text-accent" />
              Top Three Priorities
            </h2>
            <Link to="/tasks" className="text-[11px] font-medium text-accent hover:underline">
              Manage all
            </Link>
          </div>
          {topThreePriorities.length === 0 ? (
            <p className="mt-4 text-xs text-text-secondary">
              No pending tasks. Enjoy the clear board or add your top 3 priorities in Tasks.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {topThreePriorities.map((task, idx) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg-card/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[10px] font-bold text-accent">
                      {idx + 1}
                    </span>
                    <Circle className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                    <span className="truncate font-medium text-text-primary">{task.title}</span>
                  </div>
                  {task.due_date && (
                    <span className="shrink-0 text-[10px] font-medium text-text-secondary">
                      {formatDisplayDate(task.due_date)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 3. Daily Productivity Statistics (Weighted Visual Hierarchy) */}
      <div className="animate-enter stagger-2 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="glass-card-interactive relative overflow-hidden rounded-3xl p-5 lg:col-span-2">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-400/20 via-sky-300/10 to-emerald-400/15" />
          <div className="relative flex items-start justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Primary Score
              </span>
              <p className="mt-2 text-xs font-medium text-text-secondary">Daily Habit Completion</p>
              <p className="mt-1 text-4xl font-bold tracking-tight text-text-primary tabular-nums">
                {habitPct}%
              </p>
              <p className="mt-1 text-[11px] text-text-secondary">
                {completedHabits} of {habitCount} scheduled habits completed
              </p>
            </div>
            <span className="text-3xl">⚡</span>
          </div>
        </div>

        <div className="glass-surface flex flex-col justify-between rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-text-secondary">Active Habits</span>
            <span className="text-lg">🎯</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">{habitCount}</p>
        </div>

        <div className="glass-surface flex flex-col justify-between rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-text-secondary">Completed Habits</span>
            <span className="text-lg">✅</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">{completedHabits}</p>
        </div>

        <div className="glass-surface flex flex-col justify-between rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-text-secondary">Open Tasks</span>
            <span className="text-lg">📝</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">{openTasks.length}</p>
        </div>
      </div>

      {/* 4. Today's Schedule + 5. Habit vs Task Completion */}
      <div className="animate-enter stagger-3 grid gap-4 lg:grid-cols-2">
        <div className="glass-surface rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <CalendarClock className="h-4 w-4 text-sky-500" />
              Today&apos;s Schedule
            </h2>
            <Link to="/calendar" className="text-[11px] font-medium text-accent hover:underline">
              Open Calendar
            </Link>
          </div>
          {todayEvents.length === 0 ? (
            <p className="mt-4 text-xs text-text-secondary">
              Nothing scheduled for today. Your calendar is open for deep work.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {todayEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg-card/60 px-3.5 py-2.5 text-xs"
                >
                  <span className="truncate font-medium text-text-primary">{ev.title}</span>
                  <span className="shrink-0 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
                    {ev.is_all_day ? 'All Day' : ev.start_time?.slice(0, 5) ?? 'Scheduled'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-surface space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              Habit &amp; Task Completion
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              <Flame className="h-3 w-3" />
              Live Progress
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">Habits</span>
              <span className="text-text-secondary">
                {completedHabits} of {habitCount} scheduled habits completed ({habitPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-all duration-700"
                style={{ width: `${Math.max(habitPct, 2)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">Tasks</span>
              <span className="text-text-secondary">
                {completedTasksCount} of {totalTasks} tasks completed ({taskPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-amber-400 transition-all duration-700"
                style={{ width: `${Math.max(taskPct, 2)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 6. Quick Actions */}
      <div className="animate-enter stagger-4 space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Quick Actions
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="glass-card-interactive group flex items-center gap-3 rounded-2xl p-3.5"
            >
              <span className="text-xl transition-transform duration-300 group-hover:scale-125">
                {item.sticker}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-text-primary">{item.title}</p>
                <p className="truncate text-[11px] text-text-secondary">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 7. Weekly Performance + 8. Upcoming Deadlines */}
      <div className="animate-enter stagger-4 grid gap-4 lg:grid-cols-5">
        <div className="glass-surface rounded-3xl p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">Weekly Performance</h2>
            <span className="text-[11px] text-text-secondary">Habits completed (last 7 days)</span>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={24} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.2)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="completed" radius={[8, 8, 4, 4]}>
                  {weeklyData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === weeklyData.length - 1 ? '#2f5d4b' : '#94a3b8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-surface rounded-3xl p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
              Upcoming Deadlines
            </h2>
            <Link to="/calendar" className="text-[11px] font-medium text-accent hover:underline">
              View all
            </Link>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="mt-4 text-xs text-text-secondary">
              No upcoming deadlines in the next 14 days.
            </p>
          ) : (
            <ul className="space-y-2">
              {upcomingDeadlines.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg-card/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-text-primary">{item.title}</span>
                    {item.category && (
                      <span className="shrink-0 rounded-full bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium capitalize text-text-secondary">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-text-secondary tabular-nums">
                    {formatDisplayDate(item.event_date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}