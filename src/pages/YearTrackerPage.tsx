import { useEffect, useMemo, useState } from 'react';
import { eachDayOfInterval, endOfYear, format, startOfYear } from 'date-fns';
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Habit, HabitLog, isHabitScheduledOnDate } from '@/types/database';

function getCellColor(pct: number, scheduledCount: number, isFuture: boolean): string {
  if (isFuture) return '#1a222d';
  if (scheduledCount === 0) return '#1e252e';
  if (pct === 0) return '#252D38';
  if (pct < 40) return '#344E41';
  if (pct < 70) return '#588157';
  if (pct < 100) return '#A3B18A';
  return '#DAD7CD';
}

export function YearTrackerPage() {
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const loadYearData = async () => {
    if (!user) return;
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').order('sort_order', { ascending: true }),
      supabase.from('habit_logs').select('*').gte('log_date', start).lte('log_date', end),
    ]);
    if (habitsRes.data) setHabits(habitsRes.data as Habit[]);
    if (logsRes.data) setLogs(logsRes.data as HabitLog[]);
  };

  useEffect(() => {
    loadYearData();
  }, [user, year]);

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: startOfYear(new Date(year, 0, 1)),
      end: endOfYear(new Date(year, 11, 31)),
    });
  }, [year]);

  const logsByDate = useMemo(() => {
    const map: Record<string, Record<string, HabitLog>> = {};
    logs.forEach((l) => {
      if (!map[l.log_date]) map[l.log_date] = {};
      map[l.log_date][l.habit_id] = l;
    });
    return map;
  }, [logs]);

  const todayIso = format(new Date(), 'yyyy-MM-dd');

  const stats = useMemo(() => {
    let totalScheduled = 0;
    let totalCompleted = 0;
    let perfectDays = 0;
    const activeHabits =
      selectedHabitId === 'all' ? habits : habits.filter((h) => h.id === selectedHabitId);

    days.forEach((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      if (iso > todayIso) return;
      const scheduled = activeHabits.filter((h) => isHabitScheduledOnDate(h, d));
      if (!scheduled.length) return;
      const dayLogs = logsByDate[iso] || {};
      const done = scheduled.filter((h) => dayLogs[h.id]?.status === 'completed').length;
      totalScheduled += scheduled.length;
      totalCompleted += done;
      if (done === scheduled.length) perfectDays += 1;
    });

    return {
      totalScheduled,
      totalCompleted,
      perfectDays,
      completionPct: totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0,
    };
  }, [days, habits, logsByDate, selectedHabitId, todayIso]);

  const toggleLog = async (habit: Habit, dateIso: string) => {
    if (!user) return;
    const existing = logsByDate[dateIso]?.[habit.id];
    const isCompleted = existing?.status === 'completed';

    await supabase.from('habit_logs').upsert(
      {
        user_id: user.id,
        habit_id: habit.id,
        log_date: dateIso,
        completed_value: isCompleted ? 0 : habit.target_value,
        target_snapshot: habit.target_value,
        status: isCompleted ? 'incomplete' : 'completed',
      },
      { onConflict: 'habit_id,log_date' }
    );
    loadYearData();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Year Tracker</h1>
          <p className="text-sm text-text-secondary">
            {days.length}-day consistency heatmap. Click any day to edit logs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="rounded-xl border border-border bg-bg-card px-3 py-2 text-xs outline-none focus:border-accent"
          >
            <option value="all">All Habits</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-xl border border-border bg-bg-card">
            <button onClick={() => setYear((y) => y - 1)} className="p-2 hover:text-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-sm font-semibold">{year}</span>
            <button onClick={() => setYear((y) => y + 1)} className="p-2 hover:text-accent">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Completion Rate', value: `${stats.completionPct}%` },
          { label: 'Completed Instances', value: stats.totalCompleted },
          { label: 'Scheduled Instances', value: stats.totalScheduled },
          { label: 'Perfect Days', value: stats.perfectDays },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-bg-card p-4">
            <p className="text-xs text-text-secondary">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-bg-card p-5">
        <div className="grid grid-flow-col grid-rows-7 gap-1.5" style={{ width: 'max-content' }}>
          {days.map((d) => {
            const iso = format(d, 'yyyy-MM-dd');
            const isFuture = iso > todayIso;
            const activeHabits =
              selectedHabitId === 'all' ? habits : habits.filter((h) => h.id === selectedHabitId);
            const scheduled = activeHabits.filter((h) => isHabitScheduledOnDate(h, d));
            const dayLogs = logsByDate[iso] || {};
            const done = scheduled.filter((h) => dayLogs[h.id]?.status === 'completed').length;
            const pct = scheduled.length > 0 ? Math.round((done / scheduled.length) * 100) : 0;

            return (
              <button
                key={iso}
                onClick={() => setSelectedDate(iso)}
                title={`${format(d, 'EEE, MMM d, yyyy')} — ${done}/${scheduled.length} (${pct}%)`}
                className="h-3.5 w-3.5 rounded-[3px] transition hover:scale-125 hover:ring-1 hover:ring-white/60"
                style={{ backgroundColor: getCellColor(pct, scheduled.length, isFuture) }}
              />
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 text-[11px] text-text-secondary">
          <span>Less</span>
          {['#252D38', '#344E41', '#588157', '#A3B18A', '#DAD7CD'].map((c) => (
            <span key={c} className="h-3 w-3 rounded-[2px]" style={{ backgroundColor: c }} />
          ))}
          <span>More</span>
        </div>
      </div>

      {selectedDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {format(new Date(selectedDate + 'T00:00:00'), 'EEEE, MMM d, yyyy')}
              </h2>
              <button
                onClick={() => setSelectedDate(null)}
                className="rounded-lg p-1 text-text-secondary hover:bg-bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {habits.map((h) => {
                const done = logsByDate[selectedDate]?.[h.id]?.status === 'completed';
                return (
                  <button
                    key={h.id}
                    onClick={() => toggleLog(h, selectedDate)}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-bg px-3.5 py-2.5 text-left text-sm transition hover:border-accent/40"
                  >
                    <span>{h.name}</span>
                    {done ? (
                      <CheckCircle2 className="h-5 w-5" style={{ color: h.color }} />
                    ) : (
                      <Circle className="h-5 w-5 text-text-secondary" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}