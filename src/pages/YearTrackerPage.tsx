import { useEffect, useMemo, useState } from 'react';
import {
  addDays,
  eachDayOfInterval,
  endOfYear,
  format,
  getDay,
  getMonth,
  parseISO,
  startOfYear,
  subDays,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  X,
  Flame,
  Trophy,
  Download,
  Sparkles,
  CheckCheck,
  RotateCcw,
  Target,
  CalendarDays,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Habit, HabitLog, isHabitScheduledOnDate } from '@/types/database';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getCellColor(pct: number, scheduledCount: number, isFuture: boolean): string {
  if (isFuture) return 'rgba(148, 163, 184, 0.10)';
  if (scheduledCount === 0) return 'rgba(148, 163, 184, 0.16)';
  if (pct === 0) return 'rgba(148, 163, 184, 0.28)';
  if (pct < 35) return '#cbd5c0';
  if (pct < 65) return '#a3b18a';
  if (pct < 100) return '#588157';
  return '#344e41';
}

export function YearTrackerPage() {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayIso = format(today, 'yyyy-MM-dd');

  const [year, setYear] = useState(today.getFullYear());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showScheduledOnly, setShowScheduledOnly] = useState(true);
  const [hoveredInfo, setHoveredInfo] = useState<{
    iso: string;
    done: number;
    scheduled: number;
    pct: number;
  } | null>(null);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedDate) setSelectedDate(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate]);

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: startOfYear(new Date(year, 0, 1)),
      end: endOfYear(new Date(year, 11, 31)),
    });
  }, [year]);

  // Leading empty cells so Jan 1 aligns to Mon=0 .. Sun=6
  const leadingBlanks = useMemo(() => {
    const jsDay = getDay(days[0]); // Sun=0, Mon=1...
    return jsDay === 0 ? 6 : jsDay - 1;
  }, [days]);

  const monthLabelColumns = useMemo(() => {
    const totalCols = Math.ceil((leadingBlanks + days.length) / 7);
    const cols: { colIndex: number; label: string }[] = [];
    let lastMonth = -1;
    days.forEach((d, idx) => {
      const m = getMonth(d);
      if (m !== lastMonth) {
        const colIndex = Math.floor((leadingBlanks + idx) / 7);
        cols.push({ colIndex, label: MONTH_NAMES[m] });
        lastMonth = m;
      }
    });
    return { cols, totalCols };
  }, [days, leadingBlanks]);

  const logsByDate = useMemo(() => {
    const map: Record<string, Record<string, HabitLog>> = {};
    logs.forEach((l) => {
      if (!map[l.log_date]) map[l.log_date] = {};
      map[l.log_date][l.habit_id] = l;
    });
    return map;
  }, [logs]);

  const activeHabits = useMemo(
    () => (selectedHabitId === 'all' ? habits : habits.filter((h) => h.id === selectedHabitId)),
    [habits, selectedHabitId]
  );

  const stats = useMemo(() => {
    let totalScheduled = 0;
    let totalCompleted = 0;
    let perfectDays = 0;
    let currentStreak = 0;
    let bestStreak = 0;
    let runningStreak = 0;

    const monthly = Array.from({ length: 12 }, (_, idx) => ({
      month: MONTH_NAMES[idx],
      scheduled: 0,
      completed: 0,
    }));

    const pastDays: { iso: string; done: number; scheduled: number }[] = [];

    days.forEach((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      if (iso > todayIso) return;
      const scheduled = activeHabits.filter((h) => isHabitScheduledOnDate(h, d));
      if (!scheduled.length) return;
      const dayLogs = logsByDate[iso] || {};
      const done = scheduled.filter((h) => dayLogs[h.id]?.status === 'completed').length;

      totalScheduled += scheduled.length;
      totalCompleted += done;
      const m = getMonth(d);
      monthly[m].scheduled += scheduled.length;
      monthly[m].completed += done;

      const isPerfect = done === scheduled.length;
      if (isPerfect) {
        perfectDays += 1;
        runningStreak += 1;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      } else {
        runningStreak = 0;
      }

      pastDays.push({ iso, done, scheduled: scheduled.length });
    });

    // Calculate current streak walking backwards from today/most recent day
    for (let i = pastDays.length - 1; i >= 0; i--) {
      if (pastDays[i].done === pastDays[i].scheduled) {
        currentStreak += 1;
      } else {
        // Allow today to still be in progress without breaking yesterday's streak
        if (i === pastDays.length - 1 && pastDays[i].iso === todayIso && pastDays[i].done === 0) {
          continue;
        }
        break;
      }
    }

    return {
      totalScheduled,
      totalCompleted,
      perfectDays,
      currentStreak,
      bestStreak,
      completionPct: totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0,
      monthly,
    };
  }, [days, activeHabits, logsByDate, todayIso]);

  const habitLeaderboard = useMemo(() => {
    return habits
      .map((h) => {
        let scheduled = 0;
        let done = 0;
        days.forEach((d) => {
          const iso = format(d, 'yyyy-MM-dd');
          if (iso > todayIso) return;
          if (!isHabitScheduledOnDate(h, d)) return;
          scheduled += 1;
          if (logsByDate[iso]?.[h.id]?.status === 'completed') done += 1;
        });
        const pct = scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
        return { habit: h, scheduled, done, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [habits, days, logsByDate, todayIso]);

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

  const bulkUpdateDay = async (dateIso: string, markComplete: boolean) => {
    if (!user) return;
    const targetDateObj = parseISO(dateIso);
    const list = showScheduledOnly
      ? habits.filter((h) => isHabitScheduledOnDate(h, targetDateObj))
      : habits;
    if (!list.length) return;

    const rows = list.map((h) => ({
      user_id: user.id,
      habit_id: h.id,
      log_date: dateIso,
      completed_value: markComplete ? h.target_value : 0,
      target_snapshot: h.target_value,
      status: markComplete ? 'completed' : 'incomplete',
    }));

    await supabase.from('habit_logs').upsert(rows, { onConflict: 'habit_id,log_date' });
    loadYearData();
  };

  const shiftSelectedDate = (delta: number) => {
    if (!selectedDate) return;
    const next = delta > 0 ? addDays(parseISO(selectedDate), delta) : subDays(parseISO(selectedDate), Math.abs(delta));
    setSelectedDate(format(next, 'yyyy-MM-dd'));
  };

  const exportCsv = () => {
    const header = ['Date', ...habits.map((h) => `"${h.name.replace(/"/g, '""')}"`)];
    const lines = [header.join(',')];
    days.forEach((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      const row = [iso, ...habits.map((h) => (logsByDate[iso]?.[h.id]?.status === 'completed' ? '1' : '0'))];
      lines.push(row.join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `year-tracker-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedDateHabits = useMemo(() => {
    if (!selectedDate) return [];
    const dObj = parseISO(selectedDate);
    return showScheduledOnly ? habits.filter((h) => isHabitScheduledOnDate(h, dObj)) : habits;
  }, [selectedDate, habits, showScheduledOnly]);

  const selectedDateCompleted = useMemo(() => {
    if (!selectedDate) return 0;
    return selectedDateHabits.filter((h) => logsByDate[selectedDate]?.[h.id]?.status === 'completed').length;
  }, [selectedDate, selectedDateHabits, logsByDate]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Year Tracker</h1>
          <p className="text-xs text-text-secondary">
            {days.length}-day consistency heatmap. Click any square to view or backfill logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium outline-none focus:border-accent"
          >
            <option value="all">All Habits ({habits.length})</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium text-text-primary transition hover:border-accent/40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Target className="h-3.5 w-3.5 text-accent" />
            Completion Rate
          </div>
          <p className="mt-1 text-2xl font-bold text-text-primary">{stats.completionPct}%</p>
          <p className="mt-0.5 text-[11px] text-text-secondary">
            {stats.totalCompleted} / {stats.totalScheduled} scheduled
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            Current Streak
          </div>
          <p className="mt-1 text-2xl font-bold text-text-primary">
            {stats.currentStreak} <span className="text-sm font-normal text-text-secondary">days</span>
          </p>
          <p className="mt-0.5 text-[11px] text-text-secondary">Consecutive 100% days</p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Trophy className="h-3.5 w-3.5 text-accent" />
            Best Streak
          </div>
          <p className="mt-1 text-2xl font-bold text-text-primary">
            {stats.bestStreak} <span className="text-sm font-normal text-text-secondary">days</span>
          </p>
          <p className="mt-0.5 text-[11px] text-text-secondary">All-time peak in {year}</p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Perfect Days
          </div>
          <p className="mt-1 text-2xl font-bold text-text-primary">{stats.perfectDays}</p>
          <p className="mt-0.5 text-[11px] text-text-secondary">Every habit completed</p>
        </div>
      </div>

      {/* Heatmap Card */}
      <div className="glass-surface rounded-3xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
            <CalendarDays className="h-4 w-4 text-accent" />
            {hoveredInfo ? (
              <span className="text-text-primary">
                <strong>{format(parseISO(hoveredInfo.iso), 'EEE, MMM d, yyyy')}</strong> ·{' '}
                {hoveredInfo.done}/{hoveredInfo.scheduled} completed ({hoveredInfo.pct}%)
              </span>
            ) : (
              <span>Hover a day for details · Click to log or edit</span>
            )}
          </div>
          <button
            onClick={() => setSelectedDate(todayIso)}
            className="rounded-lg bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent transition hover:bg-accent/20"
          >
            Jump to Today
          </button>
        </div>

        <div className="overflow-x-auto pb-2">
          <div style={{ width: 'max-content' }}>
            {/* Month Labels */}
            <div className="mb-1.5 flex pl-8 text-[10px] font-medium text-text-secondary">
              {Array.from({ length: monthLabelColumns.totalCols }).map((_, colIdx) => {
                const match = monthLabelColumns.cols.find((c) => c.colIndex === colIdx);
                return (
                  <div key={colIdx} className="w-[18px] shrink-0">
                    {match ? match.label : ''}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              {/* Weekday Labels */}
              <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-text-secondary">
                <span className="flex h-3 items-center">Mon</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Wed</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Fri</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Sun</span>
              </div>

              {/* 7-Row Heatmap Grid */}
              <div className="grid grid-flow-col grid-rows-7 gap-1.5">
                {Array.from({ length: leadingBlanks }).map((_, i) => (
                  <div key={`blank-${i}`} className="h-3 w-3" />
                ))}
                {days.map((d) => {
                  const iso = format(d, 'yyyy-MM-dd');
                  const isFuture = iso > todayIso;
                  const isTodayCell = iso === todayIso;
                  const scheduled = activeHabits.filter((h) => isHabitScheduledOnDate(h, d));
                  const dayLogs = logsByDate[iso] || {};
                  const done = scheduled.filter((h) => dayLogs[h.id]?.status === 'completed').length;
                  const pct = scheduled.length > 0 ? Math.round((done / scheduled.length) * 100) : 0;

                  return (
                    <button
                      key={iso}
                      onClick={() => setSelectedDate(iso)}
                      onMouseEnter={() =>
                        setHoveredInfo({ iso, done, scheduled: scheduled.length, pct })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                      className={`h-3 w-3 rounded-[3px] transition hover:scale-125 ${
                        isTodayCell ? 'ring-2 ring-accent ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: getCellColor(pct, scheduled.length, isFuture) }}
                      aria-label={`${iso}: ${done}/${scheduled.length}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-text-secondary">
          <span>Less</span>
          {['rgba(148, 163, 184, 0.28)', '#cbd5c0', '#a3b18a', '#588157', '#344e41'].map((c) => (
            <span key={c} className="h-3 w-3 rounded-[2px]" style={{ backgroundColor: c }} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Monthly Breakdown + Habit Leaderboard */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass-surface rounded-3xl p-5">
          <h2 className="mb-4 text-sm font-semibold text-text-primary">Monthly Consistency</h2>
          <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-12">
            {stats.monthly.map((m) => {
              const pct = m.scheduled > 0 ? Math.round((m.completed / m.scheduled) * 100) : 0;
              return (
                <div key={m.month} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-bg-card p-0.5">
                    <div
                      className="w-full rounded-md bg-accent transition-all duration-300"
                      style={{ height: `${Math.max(m.scheduled > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-text-secondary">{m.month}</span>
                  <span className="text-[10px] font-semibold text-text-primary">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-surface rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">Habit Breakdown</h2>
            {selectedHabitId !== 'all' && (
              <button
                onClick={() => setSelectedHabitId('all')}
                className="text-[11px] font-medium text-accent hover:underline"
              >
                Show All
              </button>
            )}
          </div>
          {habitLeaderboard.length === 0 ? (
            <p className="text-xs text-text-secondary">No habits yet.</p>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {habitLeaderboard.map(({ habit, done, scheduled, pct }) => (
                <button
                  key={habit.id}
                  onClick={() =>
                    setSelectedHabitId((prev) => (prev === habit.id ? 'all' : habit.id))
                  }
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
                    selectedHabitId === habit.id
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-bg-card hover:border-accent/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-text-primary">{habit.name}</span>
                      <span className="ml-2 shrink-0 font-semibold text-accent">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: habit.color }}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-text-secondary">
                    {done}/{scheduled}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selected Day Modal */}
      {selectedDate && (
        <div
          onClick={() => setSelectedDate(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/60 bg-white/95 p-6 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#161d26]/95"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => shiftSelectedDate(-1)}
                  className="rounded-lg border border-border p-1 text-text-secondary hover:text-text-primary"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="px-1">
                  <h2 className="text-sm font-semibold text-text-primary">
                    {format(parseISO(selectedDate), 'EEEE, MMM d, yyyy')}
                  </h2>
                  <p className="text-[11px] text-text-secondary">
                    {selectedDateCompleted} / {selectedDateHabits.length} completed
                  </p>
                </div>
                <button
                  onClick={() => shiftSelectedDate(1)}
                  className="rounded-lg border border-border p-1 text-text-secondary hover:text-text-primary"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                onClick={() => setSelectedDate(null)}
                className="rounded-lg p-1 text-text-secondary hover:bg-black/5 hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Day Progress Bar */}
            <div className="h-2 overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{
                  width: `${
                    selectedDateHabits.length > 0
                      ? Math.round((selectedDateCompleted / selectedDateHabits.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            {/* Quick Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 text-text-secondary">
                <input
                  type="checkbox"
                  checked={showScheduledOnly}
                  onChange={(e) => setShowScheduledOnly(e.target.checked)}
                  className="accent-accent"
                />
                Scheduled only
              </label>
              <div className="flex gap-1.5">
                <button
                  onClick={() => bulkUpdateDay(selectedDate, true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/20"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  All Done
                </button>
                <button
                  onClick={() => bulkUpdateDay(selectedDate, false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {selectedDateHabits.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-secondary">
                  No habits scheduled on this day.
                </p>
              ) : (
                selectedDateHabits.map((h) => {
                  const done = logsByDate[selectedDate]?.[h.id]?.status === 'completed';
                  return (
                    <button
                      key={h.id}
                      onClick={() => toggleLog(h, selectedDate)}
                      className="flex w-full items-center justify-between rounded-xl border border-border bg-bg-card px-3.5 py-2.5 text-left text-sm transition hover:border-accent/40"
                    >
                      <span className={done ? 'text-text-secondary line-through' : 'font-medium'}>
                        {h.name}
                      </span>
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: h.color }} />
                      ) : (
                        <Circle className="h-5 w-5 shrink-0 text-text-secondary" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}