import { useEffect, useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [habitLogs, setHabitLogs] = useState<{ log_date: string; status: string }[]>([]);
  const [studyLogs, setStudyLogs] = useState<{ log_date: string; duration_minutes: number }[]>([]);
  const [focusSessions, setFocusSessions] = useState<{ started_at: string; duration_minutes: number }[]>([]);

  useEffect(() => {
    if (!user) return;
    const since = format(subDays(new Date(), range - 1), 'yyyy-MM-dd');
    Promise.all([
      supabase.from('habit_logs').select('log_date,status').gte('log_date', since),
      supabase.from('study_logs').select('log_date,duration_minutes').gte('log_date', since),
      supabase.from('focus_sessions').select('started_at,duration_minutes').gte('started_at', since),
    ]).then(([hRes, sRes, fRes]) => {
      setHabitLogs((hRes.data || []) as { log_date: string; status: string }[]);
      setStudyLogs((sRes.data || []) as { log_date: string; duration_minutes: number }[]);
      setFocusSessions((fRes.data || []) as { started_at: string; duration_minutes: number }[]);
    });
  }, [user, range]);

  const series = useMemo(() => {
    return Array.from({ length: Math.min(range, 14) }).map((_, i, arr) => {
      const d = subDays(new Date(), arr.length - 1 - i);
      const iso = format(d, 'yyyy-MM-dd');
      const completed = habitLogs.filter((l) => l.log_date === iso && l.status === 'completed').length;
      const studyMin = studyLogs
        .filter((l) => l.log_date === iso)
        .reduce((sum, l) => sum + l.duration_minutes, 0);
      return { day: format(d, 'MMM d'), habits: completed, studyHrs: +(studyMin / 60).toFixed(1) };
    });
  }, [habitLogs, studyLogs, range]);

  const totalCompletedHabits = habitLogs.filter((l) => l.status === 'completed').length;
  const totalStudyHrs = (studyLogs.reduce((s, l) => s + l.duration_minutes, 0) / 60).toFixed(1);
  const totalFocusHrs = (focusSessions.reduce((s, l) => s + l.duration_minutes, 0) / 60).toFixed(1);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Analytics</h1>
          <p className="text-sm text-text-secondary">
            All metrics are computed strictly from your stored cloud records.
          </p>
        </div>
        <div className="flex gap-1.5">
          {([7, 30, 90] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                range === r
                  ? 'bg-accent/20 text-accent'
                  : 'border border-border bg-bg-card text-text-secondary'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: `Habits Completed (${range}d)`, value: totalCompletedHabits },
          { label: `Study Time (${range}d)`, value: `${totalStudyHrs} hrs` },
          { label: `Focus Time (${range}d)`, value: `${totalFocusHrs} hrs` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-bg-card p-5">
            <p className="text-xs text-text-secondary">{stat.label}</p>
            <p className="mt-1.5 text-2xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Daily Habits Completed</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <XAxis dataKey="day" stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#161D26', border: '1px solid #252D38', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="habits" fill="#A3B18A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Daily Study Hours</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <XAxis dataKey="day" stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#161D26', border: '1px solid #252D38', borderRadius: '12px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="studyHrs" stroke="#D4A373" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}