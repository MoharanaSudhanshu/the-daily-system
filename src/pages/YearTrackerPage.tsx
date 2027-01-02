import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Loader2,
  Pencil,
  Copy,
  StickyNote,
  ExternalLink,
  AlertCircle,
  Check,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Habit, HabitLog, isHabitScheduledOnDate } from '@/types/database';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

type LogStatus = 'completed' | 'partial' | 'skipped' | 'incomplete';

function getCellClass(pct: number, scheduledCount: number, isFuture: boolean): string {
  if (isFuture) return 'bg-[#efe9de]/60 dark:bg-white/5';
  if (scheduledCount === 0) return 'bg-[#e8e1d4]/70 dark:bg-white/10';
  if (pct === 0) return 'bg-[#ded6c6] dark:bg-white/15';
  if (pct < 35) return 'bg-[#c9d6bf] dark:bg-[#2f4534]';
  if (pct < 65) return 'bg-[#9bb38f] dark:bg-[#496e4b]';
  if (pct < 100) return 'bg-[#588157] dark:bg-[#6a9968]';
  return 'bg-[#344e41] dark:bg-[#a3b18a]';
}

function isLogDone(log?: HabitLog): boolean {
  if (!log) return false;
  return log.status === 'completed' || (log.completed_value ?? 0) >= (log.target_snapshot ?? 1);
}

export function YearTrackerPage() {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayIso = format(today, 'yyyy-MM-dd');

  const [year, setYear] = useState(today.getFullYear());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showScheduledOnly, setShowScheduledOnly] = useState(true);
  const [modalSearch, setModalSearch] = useState('');
  const [hoveredInfo, setHoveredInfo] = useState<{
    iso: string;
    done: number;
    scheduled: number;
    pct: number;
  } | null>(null);

  // Inline log editor inside the Day Modal
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    status: LogStatus;
    completed_value: number;
    target_snapshot: number;
    notes: string;
  }>({
    status: 'completed',
    completed_value: 1,
    target_snapshot: 1,
    notes: '',
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const loadYearData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;

    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').order('sort_order', { ascending: true }),
      supabase.from('habit_logs').select('*').gte('log_date', start).lte('log_date', end),
    ]);

    if (habitsRes.error || logsRes.error) {
      setErrorMsg(habitsRes.error?.message || logsRes.error?.message || 'Failed to load logs.');
    }
    if (habitsRes.data) setHabits(habitsRes.data as Habit[]);
    if (logsRes.data) setLogs(logsRes.data as HabitLog[]);
    setLoading(false);
  }, [user, year]);

  useEffect(() => {
    loadYearData();
  }, [loadYearData]);

  const shiftSelectedDate = useCallback(
    (delta: number) => {
      if (!selectedDate) return;
      const current = parseISO(selectedDate);
      const next = delta > 0 ? addDays(current, delta) : subDays(current, Math.abs(delta));
      if (next.getFullYear() !== year) {
        setYear(next.getFullYear());
      }
      setEditingHabitId(null);
      setSelectedDate(format(next, 'yyyy-MM-dd'));
    },
    [selectedDate, year]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedDate) return;
      if (e.key === 'Escape') {
        if (editingHabitId) setEditingHabitId(null);
        else setSelectedDate(null);
      } else if (e.key === '[' && !editingHabitId) {
        shiftSelectedDate(-1);
      } else if (e.key === ']' && !editingHabitId) {
        shiftSelectedDate(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate, editingHabitId, shiftSelectedDate]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfYear(new Date(year, 0, 1)),
        end: endOfYear(new Date(year, 11, 31)),
      }),
    [year]
  );

  const leadingBlanks = useMemo(() => {
    const jsDay = getDay(days[0]);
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
    for (const l of logs) {
      if (!map[l.log_date]) map[l.log_date] = {};
      map[l.log_date][l.habit_id] = l;
    }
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

    for (const d of days) {
      const iso = format(d, 'yyyy-MM-dd');
      if (iso > todayIso) break;
      const scheduled = activeHabits.filter((h) => isHabitScheduledOnDate(h, d));
      if (!scheduled.length) continue;

      const dayLogs = logsByDate[iso] || {};
      const done = scheduled.filter((h) => isLogDone(dayLogs[h.id])).length;

      totalScheduled += scheduled.length;
      totalCompleted += done;
      const m = getMonth(d);
      monthly[m].scheduled += scheduled.length;
      monthly[m].completed += done;

      if (done === scheduled.length) {
        perfectDays += 1;
        runningStreak += 1;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      } else {
        runningStreak = 0;
      }

      pastDays.push({ iso, done, scheduled: scheduled.length });
    }

    for (let i = pastDays.length - 1; i >= 0; i--) {
      if (pastDays[i].done === pastDays[i].scheduled) {
        currentStreak += 1;
      } else if (i === pastDays.length - 1 && pastDays[i].iso === todayIso && pastDays[i].done === 0) {
        continue;
      } else {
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
        for (const d of days) {
          const iso = format(d, 'yyyy-MM-dd');
          if (iso > todayIso) break;
          if (!isHabitScheduledOnDate(h, d)) continue;
          scheduled += 1;
          if (isLogDone(logsByDate[iso]?.[h.id])) done += 1;
        }
        const pct = scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
        return { habit: h, scheduled, done, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [habits, days, logsByDate, todayIso]);

  const upsertOptimisticLog = async (
    habit: Habit,
    dateIso: string,
    next: {
      status: LogStatus;
      completed_value: number;
      target_snapshot: number;
      notes?: string | null;
    }
  ) => {
    if (!user) return;
    const prevLogs = logs;
    const existing = logsByDate[dateIso]?.[habit.id];

    const optimisticRow: HabitLog = {
      ...(existing ?? ({} as HabitLog)),
      id: existing?.id ?? `temp-${habit.id}-${dateIso}`,
      user_id: user.id,
      habit_id: habit.id,
      log_date: dateIso,
      completed_value: next.completed_value,
      target_snapshot: next.target_snapshot,
      status: next.status,
      notes: next.notes ?? existing?.notes ?? null,
    };

    setSavingId(habit.id);
    setErrorMsg(null);
    setLogs((curr) => {
      const filtered = curr.filter(
        (r) => !(r.habit_id === habit.id && r.log_date === dateIso)
      );
      return [...filtered, optimisticRow];
    });

    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(
        {
          user_id: user.id,
          habit_id: habit.id,
          log_date: dateIso,
          completed_value: next.completed_value,
          target_snapshot: next.target_snapshot,
          status: next.status,
          notes: next.notes ?? null,
        },
        { onConflict: 'habit_id,log_date' }
      )
      .select('*')
      .single();

    setSavingId(null);

    if (error) {
      setLogs(prevLogs);
      setErrorMsg(`Could not save ${habit.name}: ${error.message}`);
      return;
    }

    if (data) {
      setLogs((curr) => {
        const filtered = curr.filter(
          (r) => !(r.habit_id === habit.id && r.log_date === dateIso)
        );
        return [...filtered, data as HabitLog];
      });
    }
  };

  const toggleLog = async (habit: Habit, dateIso: string) => {
    const existing = logsByDate[dateIso]?.[habit.id];
    const done = isLogDone(existing);
    const target = existing?.target_snapshot ?? habit.target_value ?? 1;

    await upsertOptimisticLog(habit, dateIso, {
      status: done ? 'incomplete' : 'completed',
      completed_value: done ? 0 : target,
      target_snapshot: target,
      notes: existing?.notes ?? null,
    });
    showToast(done ? `Marked ${habit.name} incomplete` : `Marked ${habit.name} done`);
  };

  const openEditLog = (habit: Habit, dateIso: string) => {
    const existing = logsByDate[dateIso]?.[habit.id];
    setEditingHabitId(habit.id);
    setEditForm({
      status: (existing?.status as LogStatus) || (isLogDone(existing) ? 'completed' : 'incomplete'),
      completed_value: existing?.completed_value ?? 0,
      target_snapshot: existing?.target_snapshot ?? habit.target_value ?? 1,
      notes: existing?.notes ?? '',
    });
  };

  const saveEditedLog = async (habit: Habit, dateIso: string) => {
    const target = Math.max(1, Number(editForm.target_snapshot) || 1);
    const value = Math.max(0, Number(editForm.completed_value) || 0);
    const derivedStatus: LogStatus =
      editForm.status === 'skipped'
        ? 'skipped'
        : value >= target || editForm.status === 'completed'
        ? 'completed'
        : value > 0
        ? 'partial'
        : 'incomplete';

    await upsertOptimisticLog(habit, dateIso, {
      status: derivedStatus,
      completed_value: derivedStatus === 'completed' ? Math.max(value, target) : value,
      target_snapshot: target,
      notes: editForm.notes.trim() || null,
    });

    setEditingHabitId(null);
    showToast(`Updated ${habit.name}`);
  };

  const clearHabitLog = async (habit: Habit, dateIso: string) => {
    if (!user) return;
    const prevLogs = logs;
    setSavingId(habit.id);
    setLogs((curr) => curr.filter((r) => !(r.habit_id === habit.id && r.log_date === dateIso)));

    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('user_id', user.id)
      .eq('habit_id', habit.id)
      .eq('log_date', dateIso);

    setSavingId(null);
    setEditingHabitId(null);
    if (error) {
      setLogs(prevLogs);
      setErrorMsg(error.message);
      return;
    }
    showToast(`Cleared ${habit.name} log`);
  };

  const bulkUpdateDay = async (dateIso: string, markComplete: boolean) => {
    if (!user) return;
    const targetDateObj = parseISO(dateIso);
    const list = showScheduledOnly
      ? habits.filter((h) => isHabitScheduledOnDate(h, targetDateObj))
      : habits;
    if (!list.length) return;

    const prevLogs = logs;
    const rows = list.map((h) => ({
      user_id: user.id,
      habit_id: h.id,
      log_date: dateIso,
      completed_value: markComplete ? h.target_value || 1 : 0,
      target_snapshot: h.target_value || 1,
      status: markComplete ? ('completed' as const) : ('incomplete' as const),
      notes: logsByDate[dateIso]?.[h.id]?.notes ?? null,
    }));

    setLogs((curr) => {
      const ids = new Set(list.map((h) => h.id));
      const kept = curr.filter((r) => !(r.log_date === dateIso && ids.has(r.habit_id)));
      return [...kept, ...(rows as HabitLog[])];
    });

    const { error } = await supabase.from('habit_logs').upsert(rows, { onConflict: 'habit_id,log_date' });
    if (error) {
      setLogs(prevLogs);
      setErrorMsg(error.message);
      return;
    }
    await loadYearData();
    showToast(markComplete ? 'Marked all habits done' : 'Cleared day logs');
  };

  const copyPreviousDayLogs = async (dateIso: string) => {
    if (!user) return;
    const prevIso = format(subDays(parseISO(dateIso), 1), 'yyyy-MM-dd');
    const prevMap = logsByDate[prevIso];
    if (!prevMap) {
      showToast('No logs on previous day to copy');
      return;
    }

    const rows = habits
      .filter((h) => isLogDone(prevMap[h.id]))
      .map((h) => ({
        user_id: user.id,
        habit_id: h.id,
        log_date: dateIso,
        completed_value: prevMap[h.id].completed_value || h.target_value || 1,
        target_snapshot: prevMap[h.id].target_snapshot || h.target_value || 1,
        status: 'completed' as const,
        notes: prevMap[h.id].notes ?? null,
      }));

    if (!rows.length) {
      showToast('No completed habits on previous day');
      return;
    }

    const { error } = await supabase.from('habit_logs').upsert(rows, { onConflict: 'habit_id,log_date' });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadYearData();
    showToast(`Copied ${rows.length} completed habits from ${prevIso}`);
  };

  const exportCsv = () => {
    const header = ['Date', ...habits.map((h) => `"${h.name.replace(/"/g, '""')}"`)];
    const lines = [header.join(',')];
    for (const d of days) {
      const iso = format(d, 'yyyy-MM-dd');
      const row = [
        iso,
        ...habits.map((h) => (isLogDone(logsByDate[iso]?.[h.id]) ? '1' : '0')),
      ];
      lines.push(row.join(','));
    }
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `year-tracker-${year}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const selectedDateHabits = useMemo(() => {
    if (!selectedDate) return [];
    const dObj = parseISO(selectedDate);
    const base = showScheduledOnly ? habits.filter((h) => isHabitScheduledOnDate(h, dObj)) : habits;
    const q = modalSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((h) => h.name.toLowerCase().includes(q));
  }, [selectedDate, habits, showScheduledOnly, modalSearch]);

  const selectedDateCompleted = useMemo(() => {
    if (!selectedDate) return 0;
    return selectedDateHabits.filter((h) => isLogDone(logsByDate[selectedDate]?.[h.id])).length;
  }, [selectedDate, selectedDateHabits, logsByDate]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
            Year Tracker
          </h1>
          <p className="mt-1 text-xs text-[#7c7063] dark:text-[#a69e92]">
            {days.length}-day consistency heatmap. Click any square to mark done, edit values, or add notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#2e241d] shadow-sm outline-none transition focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
          >
            <option value="all">All Habits ({habits.length})</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <Link
            to="/habits"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#7c5c3e] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#d8c3ab]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Manage Habits
          </Link>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#2e241d] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
          >
            <Download className="h-3.5 w-3.5 text-[#7c5c3e] dark:text-[#d8c3ab]" />
            Export CSV
          </button>

          <div className="flex items-center rounded-xl border border-[#dfd8cb] bg-white shadow-sm dark:border-white/10 dark:bg-[#161c18]">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className="p-2 text-[#5e5246] transition hover:text-[#7c5c3e] dark:text-[#a69e92] dark:hover:text-[#f5f2eb]"
              aria-label="Previous year"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-serif text-sm font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              {year}
            </span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              className="p-2 text-[#5e5246] transition hover:text-[#7c5c3e] dark:text-[#a69e92] dark:hover:text-[#f5f2eb]"
              aria-label="Next year"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Toast / Error Banners */}
      {errorMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {toastMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-[#588157]/30 bg-[#588157]/10 px-4 py-2 text-xs font-medium text-[#344e41] dark:text-[#c9d6bf]">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {toastMsg}
          </span>
          <button type="button" onClick={() => setToastMsg(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            <Target className="h-3.5 w-3.5 text-[#588157]" />
            Completion Rate
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {stats.completionPct}%
          </p>
          <p className="mt-0.5 text-[11px] text-[#7c7063] dark:text-[#a69e92]">
            {stats.totalCompleted} / {stats.totalScheduled} scheduled
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            <Flame className="h-3.5 w-3.5 text-[#b56d3b]" />
            Current Streak
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {stats.currentStreak}{' '}
            <span className="font-sans text-xs font-normal text-[#7c7063] dark:text-[#a69e92]">
              days
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#7c7063] dark:text-[#a69e92]">
            Consecutive 100% days
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            <Trophy className="h-3.5 w-3.5 text-[#7c5c3e] dark:text-[#d8c3ab]" />
            Best Streak
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {stats.bestStreak}{' '}
            <span className="font-sans text-xs font-normal text-[#7c7063] dark:text-[#a69e92]">
              days
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#7c7063] dark:text-[#a69e92]">
            Peak consistency in {year}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            <Sparkles className="h-3.5 w-3.5 text-[#588157]" />
            Perfect Days
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {stats.perfectDays}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7c7063] dark:text-[#a69e92]">
            Every habit completed
          </p>
        </div>
      </div>

      {/* Heatmap Card */}
      <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            <CalendarDays className="h-4 w-4 text-[#7c5c3e] dark:text-[#d8c3ab]" />
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading {year} logs...
              </span>
            ) : hoveredInfo ? (
              <span className="text-[#2e241d] dark:text-[#f5f2eb]">
                <strong>{format(parseISO(hoveredInfo.iso), 'EEE, MMM d, yyyy')}</strong> ·{' '}
                {hoveredInfo.done}/{hoveredInfo.scheduled} completed ({hoveredInfo.pct}%)
              </span>
            ) : (
              <span>Hover a day for details · Click to log or edit</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (year !== today.getFullYear()) setYear(today.getFullYear());
              setEditingHabitId(null);
              setSelectedDate(todayIso);
            }}
            className="rounded-full border border-[#dfd8cb] bg-white px-3 py-1 text-[11px] font-semibold text-[#7c5c3e] transition hover:border-[#7c5c3e] hover:bg-[#efe5d8]/60 dark:border-white/10 dark:bg-white/5 dark:text-[#d8c3ab]"
          >
            Jump to Today
          </button>
        </div>

        <div className="overflow-x-auto pb-2">
          <div style={{ width: 'max-content' }}>
            <div className="mb-1.5 flex pl-8 text-[10px] font-medium text-[#7c7063] dark:text-[#a69e92]">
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
              <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-[#7c7063] dark:text-[#a69e92]">
                <span className="flex h-3 items-center">Mon</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Wed</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Fri</span>
                <span className="h-3" />
                <span className="flex h-3 items-center">Sun</span>
              </div>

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
                  const done = scheduled.filter((h) => isLogDone(dayLogs[h.id])).length;
                  const pct = scheduled.length > 0 ? Math.round((done / scheduled.length) * 100) : 0;

                  return (
                    <button
                      type="button"
                      key={iso}
                      onClick={() => {
                        setEditingHabitId(null);
                        setSelectedDate(iso);
                      }}
                      onMouseEnter={() =>
                        setHoveredInfo({ iso, done, scheduled: scheduled.length, pct })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                      className={`h-3 w-3 rounded-[3px] transition hover:scale-125 ${getCellClass(
                        pct,
                        scheduled.length,
                        isFuture
                      )} ${
                        isTodayCell
                          ? 'ring-2 ring-[#7c5c3e] ring-offset-1 ring-offset-[#faf7f0] dark:ring-[#d8c3ab] dark:ring-offset-[#161c18]'
                          : ''
                      }`}
                      aria-label={`${iso}: ${done}/${scheduled.length}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-[#7c7063] dark:text-[#a69e92]">
          <span>Less</span>
          {[
            'bg-[#ded6c6] dark:bg-white/15',
            'bg-[#c9d6bf] dark:bg-[#2f4534]',
            'bg-[#9bb38f] dark:bg-[#496e4b]',
            'bg-[#588157] dark:bg-[#6a9968]',
            'bg-[#344e41] dark:bg-[#a3b18a]',
          ].map((cls) => (
            <span key={cls} className={`h-3 w-3 rounded-[2px] ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Monthly Breakdown + Habit Leaderboard */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <h2 className="mb-4 font-serif text-base font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            Monthly Consistency
          </h2>
          <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-12">
            {stats.monthly.map((m) => {
              const pct = m.scheduled > 0 ? Math.round((m.completed / m.scheduled) * 100) : 0;
              return (
                <div key={m.month} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-[#efe9de] p-0.5 dark:bg-white/5">
                    <div
                      className="w-full rounded-md bg-[#588157] transition-all duration-300 dark:bg-[#a3b18a]"
                      style={{ height: `${Math.max(m.scheduled > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#7c7063] dark:text-[#a69e92]">
                    {m.month}
                  </span>
                  <span className="text-[10px] font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              Habit Breakdown
            </h2>
            {selectedHabitId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedHabitId('all')}
                className="text-[11px] font-semibold text-[#7c5c3e] hover:underline dark:text-[#d8c3ab]"
              >
                Show All
              </button>
            )}
          </div>
          {habitLeaderboard.length === 0 ? (
            <p className="text-xs text-[#7c7063] dark:text-[#a69e92]">No habits yet.</p>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {habitLeaderboard.map(({ habit, done, scheduled, pct }) => (
                <button
                  type="button"
                  key={habit.id}
                  onClick={() =>
                    setSelectedHabitId((prev) => (prev === habit.id ? 'all' : habit.id))
                  }
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
                    selectedHabitId === habit.id
                      ? 'border-[#588157] bg-[#588157]/10 dark:border-[#a3b18a] dark:bg-[#a3b18a]/10'
                      : 'border-[#e6dfd3] bg-white hover:border-[#7c5c3e]/50 dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-[#2e241d] dark:text-[#f5f2eb]">
                        {habit.name}
                      </span>
                      <span className="ml-2 shrink-0 font-semibold text-[#588157] dark:text-[#a3b18a]">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#efe9de] dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: habit.color }}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-[#7c7063] dark:text-[#a69e92]">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-2xl dark:border-white/10 dark:bg-[#161c18]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(-1)}
                  className="rounded-lg border border-[#dfd8cb] bg-white p-1 text-[#5e5246] transition hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="px-1">
                  <h2 className="font-serif text-base font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                    {format(parseISO(selectedDate), 'EEEE, MMM d, yyyy')}
                  </h2>
                  <p className="text-[11px] text-[#7c7063] dark:text-[#a69e92]">
                    {selectedDateCompleted} / {selectedDateHabits.length} completed · Use [ / ] to step days
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(1)}
                  className="rounded-lg border border-[#dfd8cb] bg-white p-1 text-[#5e5246] transition hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]"
                  aria-label="Next day"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="rounded-lg p-1 text-[#7c7063] transition hover:bg-[#efe5d8]/70 hover:text-[#2e241d] dark:hover:bg-white/10"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Day Progress Bar */}
            <div className="h-2 overflow-hidden rounded-full bg-[#e8e1d4] dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#588157] transition-all duration-300 dark:bg-[#a3b18a]"
                style={{
                  width: `${
                    selectedDateHabits.length > 0
                      ? Math.round((selectedDateCompleted / selectedDateHabits.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            {/* Filter & Bulk Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-[#7c7063] dark:text-[#a69e92]">
                  <input
                    type="checkbox"
                    checked={showScheduledOnly}
                    onChange={(e) => setShowScheduledOnly(e.target.checked)}
                    className="accent-[#588157]"
                  />
                  Scheduled only
                </label>
                <input
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Filter..."
                  className="w-28 rounded-lg border border-[#dfd8cb] bg-white px-2 py-1 text-[11px] text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#f5f2eb]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => copyPreviousDayLogs(selectedDate)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dfd8cb] bg-white px-2 py-1 text-[11px] font-medium text-[#7c5c3e] transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#d8c3ab]"
                  title="Copy completed habits from previous day"
                >
                  <Copy className="h-3 w-3" />
                  Copy Prev
                </button>
                <button
                  type="button"
                  onClick={() => bulkUpdateDay(selectedDate, true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#588157]/15 px-2.5 py-1 text-[11px] font-semibold text-[#344e41] transition hover:bg-[#588157]/25 dark:bg-[#a3b18a]/15 dark:text-[#d6e2cf]"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  All Done
                </button>
                <button
                  type="button"
                  onClick={() => bulkUpdateDay(selectedDate, false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dfd8cb] bg-white px-2.5 py-1 text-[11px] font-medium text-[#7c7063] transition hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {selectedDateHabits.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#7c7063] dark:text-[#a69e92]">
                  No habits match on this day.
                </p>
              ) : (
                selectedDateHabits.map((h) => {
                  const log = logsByDate[selectedDate]?.[h.id];
                  const done = isLogDone(log);
                  const isEditing = editingHabitId === h.id;
                  const isSaving = savingId === h.id;

                  return (
                    <div
                      key={h.id}
                      className="rounded-xl border border-[#e6dfd3] bg-white p-3 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => toggleLog(h, selectedDate)}
                          className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left text-sm transition"
                        >
                          <div className="min-w-0">
                            <span
                              className={
                                done
                                  ? 'text-[#7c7063] line-through dark:text-[#8f887d]'
                                  : 'font-medium text-[#2e241d] dark:text-[#f5f2eb]'
                              }
                            >
                              {h.name}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#7c7063] dark:text-[#a69e92]">
                              <span>
                                {log?.completed_value ?? 0}/{log?.target_snapshot ?? h.target_value ?? 1}{' '}
                                units
                              </span>
                              {log?.status === 'partial' && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                                  partial
                                </span>
                              )}
                              {log?.status === 'skipped' && (
                                <span className="rounded bg-stone-500/15 px-1.5 py-0.5 text-stone-600 dark:text-stone-300">
                                  skipped
                                </span>
                              )}
                              {log?.notes && (
                                <span className="inline-flex items-center gap-0.5 text-[#7c5c3e] dark:text-[#d8c3ab]">
                                  <StickyNote className="h-2.5 w-2.5" />
                                  note
                                </span>
                              )}
                            </div>
                          </div>

                          {isSaving ? (
                            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#7c5c3e]" />
                          ) : done ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: h.color }} />
                          ) : (
                            <Circle className="h-5 w-5 shrink-0 text-[#b7aea0] dark:text-[#6e6a63]" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingHabitId(null) : openEditLog(h, selectedDate))}
                          className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-[#efe5d8]/70 hover:text-[#2e241d] dark:hover:bg-white/10"
                          title="Edit log value, status & notes"
                          aria-label={`Edit ${h.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isEditing && (
                        <div className="mt-3 space-y-2.5 border-t border-[#e6dfd3] pt-3 text-xs dark:border-white/10">
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="mb-1 block text-[10px] text-[#7c7063]">Value</label>
                              <input
                                type="number"
                                min={0}
                                value={editForm.completed_value}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, completed_value: Number(e.target.value) }))
                                }
                                className="w-full rounded-lg border border-[#dfd8cb] bg-[#faf7f0] px-2 py-1.5 text-[#2e241d] outline-none dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[#7c7063]">Target</label>
                              <input
                                type="number"
                                min={1}
                                value={editForm.target_snapshot}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, target_snapshot: Number(e.target.value) }))
                                }
                                className="w-full rounded-lg border border-[#dfd8cb] bg-[#faf7f0] px-2 py-1.5 text-[#2e241d] outline-none dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[#7c7063]">Status</label>
                              <select
                                value={editForm.status}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, status: e.target.value as LogStatus }))
                                }
                                className="w-full rounded-lg border border-[#dfd8cb] bg-[#faf7f0] px-2 py-1.5 text-[#2e241d] outline-none dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
                              >
                                <option value="completed">completed</option>
                                <option value="partial">partial</option>
                                <option value="skipped">skipped</option>
                                <option value="incomplete">incomplete</option>
                              </select>
                            </div>
                          </div>

                          <input
                            value={editForm.notes}
                            onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                            placeholder="Optional note for this day..."
                            className="w-full rounded-lg border border-[#dfd8cb] bg-[#faf7f0] px-2.5 py-1.5 text-[#2e241d] outline-none dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
                          />

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => clearHabitLog(h, selectedDate)}
                              className="rounded-lg px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-500/10"
                            >
                              Clear log
                            </button>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingHabitId(null)}
                                className="rounded-lg border border-[#dfd8cb] px-2.5 py-1 text-[11px] text-[#7c7063]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditedLog(h, selectedDate)}
                                className="rounded-lg bg-[#344e41] px-3 py-1 text-[11px] font-semibold text-[#faf7f0] hover:bg-[#588157]"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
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