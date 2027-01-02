import { useEffect, useMemo, useState } from 'react';
import { format, startOfDay, subDays } from 'date-fns';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import {
  CheckCircle2,
  BookOpen,
  Timer,
  Flame,
  AlertCircle,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface HabitLogRow {
  log_date: string;
  status: string;
}

interface StudyLogRow {
  log_date: string;
  duration_minutes: number;
}

interface FocusSessionRow {
  started_at: string;
  duration_minutes: number;
}

interface DailyPoint {
  iso: string;
  day: string;
  habits: number;
  studyHrs: number;
  focusHrs: number;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
}

function EditorialTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#e6dfd3] bg-[#faf7f0] px-3 py-2 text-xs shadow-md dark:border-white/15 dark:bg-[#161c18]">
      <p className="mb-1 font-serif text-sm font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
        {label}
      </p>
      {payload.map((entry) => {
        const unit = entry.dataKey === 'habits' ? 'done' : 'hrs';
        return (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-4 text-[#5e5246] dark:text-[#c9c2b8]"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || '#7c5c3e' }}
              />
              {entry.name}
            </span>
            <span className="tabular-nums font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              {entry.value} {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function AnalyticsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [habitLogs, setHabitLogs] = useState<HabitLogRow[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLogRow[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const startDate = startOfDay(subDays(new Date(), range - 1));
    const sinceDateStr = format(startDate, 'yyyy-MM-dd');
    const sinceIsoStr = startDate.toISOString();

    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      supabase.from('habit_logs').select('log_date,status').gte('log_date', sinceDateStr),
      supabase.from('study_logs').select('log_date,duration_minutes').gte('log_date', sinceDateStr),
      supabase
        .from('focus_sessions')
        .select('started_at,duration_minutes')
        .gte('started_at', sinceIsoStr),
    ])
      .then(([hRes, sRes, fRes]) => {
        if (!active) return;

        const firstErr = hRes.error || sRes.error || fRes.error;
        if (firstErr) {
          setErrorMsg(firstErr.message);
        }

        setHabitLogs((hRes.data || []) as HabitLogRow[]);
        setStudyLogs((sRes.data || []) as StudyLogRow[]);
        setFocusSessions((fRes.data || []) as FocusSessionRow[]);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg((err as Error).message || 'Failed to load analytics data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, range]);

  const series = useMemo<DailyPoint[]>(() => {
    const habitByDate = new Map<string, number>();
    for (const log of habitLogs) {
      if (log.status === 'completed') {
        habitByDate.set(log.log_date, (habitByDate.get(log.log_date) ?? 0) + 1);
      }
    }

    const studyByDate = new Map<string, number>();
    for (const log of studyLogs) {
      studyByDate.set(log.log_date, (studyByDate.get(log.log_date) ?? 0) + (log.duration_minutes || 0));
    }

    const focusByDate = new Map<string, number>();
    for (const session of focusSessions) {
      const isoDay = format(new Date(session.started_at), 'yyyy-MM-dd');
      focusByDate.set(isoDay, (focusByDate.get(isoDay) ?? 0) + (session.duration_minutes || 0));
    }

    return Array.from({ length: range }).map((_, i) => {
      const d = subDays(new Date(), range - 1 - i);
      const iso = format(d, 'yyyy-MM-dd');
      const studyMin = studyByDate.get(iso) ?? 0;
      const focusMin = focusByDate.get(iso) ?? 0;
      return {
        iso,
        day: format(d, range === 90 ? 'MMM d' : 'MMM d'),
        habits: habitByDate.get(iso) ?? 0,
        studyHrs: +(studyMin / 60).toFixed(1),
        focusHrs: +(focusMin / 60).toFixed(1),
      };
    });
  }, [habitLogs, studyLogs, focusSessions, range]);

  const stats = useMemo(() => {
    const totalCompletedHabits = habitLogs.filter((l) => l.status === 'completed').length;
    const totalStudyMin = studyLogs.reduce((s, l) => s + (l.duration_minutes || 0), 0);
    const totalFocusMin = focusSessions.reduce((s, l) => s + (l.duration_minutes || 0), 0);

    const activeDays = series.filter((p) => p.habits > 0 || p.studyHrs > 0 || p.focusHrs > 0).length;
    const bestDay = series.reduce<DailyPoint | null>((best, curr) => {
      const currScore = curr.habits * 10 + curr.studyHrs * 5 + curr.focusHrs * 5;
      if (!best) return currScore > 0 ? curr : null;
      const bestScore = best.habits * 10 + best.studyHrs * 5 + best.focusHrs * 5;
      return currScore > bestScore ? curr : best;
    }, null);

    return {
      totalCompletedHabits,
      avgHabits: (totalCompletedHabits / range).toFixed(1),
      totalStudyHrs: (totalStudyMin / 60).toFixed(1),
      avgStudyHrs: (totalStudyMin / 60 / range).toFixed(1),
      totalFocusHrs: (totalFocusMin / 60).toFixed(1),
      avgFocusHrs: (totalFocusMin / 60 / range).toFixed(1),
      activeDays,
      bestDay,
      hasData: totalCompletedHabits > 0 || totalStudyMin > 0 || totalFocusMin > 0,
    };
  }, [habitLogs, studyLogs, focusSessions, series, range]);

  const xAxisInterval = range === 7 ? 0 : range === 30 ? 4 : 13;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header & Range Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
            All metrics are computed directly from your stored cloud records.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#e6dfd3] bg-[#faf7f0] p-1 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          {([7, 30, 90] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                range === r
                  ? 'bg-[#7c5c3e] text-white shadow-sm'
                  : 'text-[#7c7063] hover:text-[#2e241d] dark:text-[#a69e92] dark:hover:text-[#f5f2eb]'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded p-0.5 hover:bg-black/5"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Habits Completed ({range}d)
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#4a7859] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : stats.totalCompletedHabits}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            Avg {stats.avgHabits} / day
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Study Time ({range}d)
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.totalStudyHrs}h`}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            Avg {stats.avgStudyHrs} hrs / day
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Focus Time ({range}d)
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8f1f8] text-[#3b6a8c] dark:bg-[#1a2834] dark:text-[#9cc5e3]">
              <Timer className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.totalFocusHrs}h`}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            Avg {stats.avgFocusHrs} hrs / day
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Active Days ({range}d)
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.activeDays}/${range}`}
          </p>
          <p className="mt-1 truncate text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            {stats.bestDay ? `Best day: ${stats.bestDay.day}` : 'No peak day yet'}
          </p>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] py-16 text-sm text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Computing your analytics...
        </div>
      )}

      {/* Empty State */}
      {!loading && !stats.hasData && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-16 text-center dark:border-white/15 dark:bg-[#161c18]">
          <Sparkles className="mb-3 h-9 w-9 text-[#9e9488]" />
          <h2 className="font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            No records in the last {range} days
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#7c7063] dark:text-[#a69e92]">
            Complete a habit, log a study session, or run the Focus Timer to see your charts bloom here.
          </p>
        </div>
      )}

      {/* Charts Grid */}
      {!loading && stats.hasData && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Habits Bar Chart */}
          <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                Daily Habits Completed
              </h2>
              <span className="rounded-full bg-[#e8f1eb] px-2.5 py-0.5 text-[10px] font-semibold text-[#4a7859] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
                Last {range}d
              </span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6dfd3" strokeOpacity={0.65} />
                  <XAxis
                    dataKey="day"
                    stroke="#9e9488"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis
                    stroke="#9e9488"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<EditorialTooltip />} cursor={{ fill: 'rgba(124, 92, 62, 0.06)' }} />
                  <Bar dataKey="habits" name="Habits" fill="#588157" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Study Hours Line Chart */}
          <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                Daily Study Hours
              </h2>
              <span className="rounded-full bg-[#f7ebe4] px-2.5 py-0.5 text-[10px] font-semibold text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]">
                Last {range}d
              </span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6dfd3" strokeOpacity={0.65} />
                  <XAxis
                    dataKey="day"
                    stroke="#9e9488"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis stroke="#9e9488" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip content={<EditorialTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="studyHrs"
                    name="Study"
                    stroke="#d48b6c"
                    strokeWidth={2.5}
                    dot={range <= 30 ? { r: 3, fill: '#d48b6c', strokeWidth: 0 } : false}
                    activeDot={{ r: 5, fill: '#7c5c3e' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Focus Time Area Chart (Full Width) */}
          <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18] lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                Daily Focus Timer Hours
              </h2>
              <span className="rounded-full bg-[#e8f1f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#3b6a8c] dark:bg-[#1a2834] dark:text-[#9cc5e3]">
                Last {range}d
              </span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="focusAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7eaed3" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#7eaed3" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6dfd3" strokeOpacity={0.65} />
                  <XAxis
                    dataKey="day"
                    stroke="#9e9488"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    interval={xAxisInterval}
                  />
                  <YAxis stroke="#9e9488" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip content={<EditorialTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="focusHrs"
                    name="Focus"
                    stroke="#5b8db8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#focusAreaFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}