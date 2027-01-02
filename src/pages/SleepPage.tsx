import { useEffect, useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { Moon, Plus, Pencil } from 'lucide-react';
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
import { DateNavigator } from '@/components/ui/DateNavigator';

interface SleepLog {
  id: string;
  log_date: string;
  duration_hours: number;
  quality: number | null;
  notes: string | null;
}

export function SleepPage() {
  const { user } = useAuth();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [form, setForm] = useState({
    duration_hours: 7.5,
    quality: 4,
    notes: '',
  });

  const isToday = selectedDate === todayStr;

  const fetchLogs = async (targetDate = selectedDate) => {
    if (!user) return;
    const { data } = await supabase
      .from('sleep_logs')
      .select('*')
      .lte('log_date', targetDate)
      .order('log_date', { ascending: false })
      .limit(14);
    if (data) {
      const typed = data as SleepLog[];
      setLogs(typed);
      const existing = typed.find((l) => l.log_date === targetDate);
      if (existing) {
        setForm({
          duration_hours: Number(existing.duration_hours),
          quality: Number(existing.quality ?? 4),
          notes: existing.notes ?? '',
        });
      } else {
        setForm({
          duration_hours: 7.5,
          quality: 4,
          notes: '',
        });
      }
    }
  };

  useEffect(() => {
    fetchLogs(selectedDate);
  }, [user, selectedDate]);

  const saveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await supabase.from('sleep_logs').upsert(
      {
        user_id: user.id,
        log_date: selectedDate,
        duration_hours: Number(form.duration_hours),
        quality: Number(form.quality),
        notes: form.notes.trim() || null,
      },
      { onConflict: 'user_id,log_date' }
    );
    fetchLogs(selectedDate);
  };

  const chartData = useMemo(() => {
    const anchor = parseISO(selectedDate);
    return Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(anchor, 6 - i);
      const iso = format(d, 'yyyy-MM-dd');
      const match = logs.find((l) => l.log_date === iso);
      return { day: format(d, 'EEE'), hours: match ? Number(match.duration_hours) : 0 };
    });
  }, [logs, selectedDate]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Sleep Tracker</h1>
          <p className="text-sm text-text-secondary">
            Monitor nightly duration, sleep quality, and weekly recovery trends.
          </p>
        </div>
        <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
      </div>

      {!isToday && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          Editing sleep log for{' '}
          <strong>{format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</strong>.
        </div>
      )}

      <form
        onSubmit={saveSleep}
        className="grid gap-3 rounded-2xl border border-border bg-bg-card p-5 sm:grid-cols-4"
      >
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
        <input
          type="text"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Notes (optional)"
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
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
          <h2 className="text-sm font-semibold">
            {isToday
              ? '7-Day Sleep Trend (hours)'
              : `7-Day Sleep Trend Ending ${format(parseISO(selectedDate), 'MMM d')} (hours)`}
          </h2>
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

      {logs.length > 0 && (
        <div className="rounded-2xl border border-border bg-bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold">Recent Sleep Logs</h2>
          <div className="space-y-2">
            {logs.slice(0, 7).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl border border-border bg-bg/60 px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-text-primary">
                    {format(parseISO(log.log_date), 'MMM d, yyyy')}
                  </span>
                  <span className="text-text-secondary">
                    {Number(log.duration_hours)} hrs · Quality {log.quality ?? '-'}/5
                  </span>
                  {log.notes && <span className="text-text-secondary/80 italic">&ldquo;{log.notes}&rdquo;</span>}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate(log.log_date)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent/10"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}