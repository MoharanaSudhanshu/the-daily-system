import { useEffect, useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import { Moon, Plus } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface SleepLog {
  id: string;
  log_date: string;
  duration_hours: number;
  quality: number | null;
  notes: string | null;
}

export function SleepPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [form, setForm] = useState({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    duration_hours: 7.5,
    quality: 4,
    notes: '',
  });

  const fetchLogs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('sleep_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(14);
    if (data) setLogs(data as SleepLog[]);
  };

  useEffect(() => {
    fetchLogs();
  }, [user]);

  const saveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await supabase.from('sleep_logs').upsert(
      {
        user_id: user.id,
        log_date: form.log_date,
        duration_hours: Number(form.duration_hours),
        quality: Number(form.quality),
        notes: form.notes.trim() || null,
      },
      { onConflict: 'user_id,log_date' }
    );
    setForm({ ...form, notes: '' });
    fetchLogs();
  };

  const chartData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      const iso = format(d, 'yyyy-MM-dd');
      const match = logs.find((l) => l.log_date === iso);
      return { day: format(d, 'EEE'), hours: match ? Number(match.duration_hours) : 0 };
    });
  }, [logs]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Sleep Tracker</h1>
        <p className="text-sm text-text-secondary">
          Monitor nightly duration, sleep quality, and weekly recovery trends.
        </p>
      </div>

      <form onSubmit={saveSleep} className="grid gap-3 rounded-2xl border border-border bg-bg-card p-5 sm:grid-cols-4">
        <input
          type="date"
          value={form.log_date}
          onChange={(e) => setForm({ ...form, log_date: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          step="0.25"
          min="0"
          max="24"
          value={form.duration_hours}
          onChange={(e) => setForm({ ...form, duration_hours: Number(e.target.value) })}
          placeholder="Hours slept"
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <select
          value={form.quality}
          onChange={(e) => setForm({ ...form, quality: Number(e.target.value) })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        >
          {[1, 2, 3, 4, 5].map((q) => (
            <option key={q} value={q}>
              Quality: {q}/5
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          Save Sleep
        </button>
      </form>

      <div className="rounded-2xl border border-border bg-bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Moon className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold">7-Day Sleep Trend (hours)</h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <XAxis dataKey="day" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} domain={[0, 12]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161D26',
                  border: '1px solid #252D38',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#D4A373"
                fill="#D4A373"
                fillOpacity={0.2}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}