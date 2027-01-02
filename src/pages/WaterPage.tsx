import { useEffect, useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { Droplets, Plus, RotateCcw, Settings2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { DateNavigator } from '@/components/ui/DateNavigator';

interface WaterLog {
  id: string;
  log_date: string;
  amount_ml: number;
  created_at: string;
}

export function WaterPage() {
  const { user } = useAuth();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [logs, setLogs] = useState<WaterLog[]>([]);
  const [targetMl, setTargetMl] = useState(3000);
  const [customMl, setCustomMl] = useState(250);
  const [editingTarget, setEditingTarget] = useState(false);

  const isToday = selectedDate === todayStr;

  const fetchData = async (targetDate = selectedDate) => {
    if (!user) return;
    const anchor = parseISO(targetDate);
    const weekAgo = format(subDays(anchor, 6), 'yyyy-MM-dd');

    const [logsRes, settingsRes] = await Promise.all([
      supabase
        .from('water_logs')
        .select('*')
        .gte('log_date', weekAgo)
        .lte('log_date', targetDate)
        .order('created_at', { ascending: false }),
      supabase.from('user_settings').select('water_target_ml').eq('user_id', user.id).maybeSingle(),
    ]);
    if (logsRes.data) setLogs(logsRes.data as WaterLog[]);
    if (settingsRes.data?.water_target_ml) setTargetMl(settingsRes.data.water_target_ml);
  };

  useEffect(() => {
    fetchData(selectedDate);
  }, [user, selectedDate]);

  const dateLogs = useMemo(
    () => logs.filter((l) => l.log_date === selectedDate),
    [logs, selectedDate]
  );
  const totalForDate = useMemo(
    () => dateLogs.reduce((sum, l) => sum + l.amount_ml, 0),
    [dateLogs]
  );
  const pct = Math.min(100, Math.round((totalForDate / Math.max(1, targetMl)) * 100));

  const addWater = async (amount_ml: number) => {
    if (!user || amount_ml <= 0) return;
    await supabase
      .from('water_logs')
      .insert({ user_id: user.id, log_date: selectedDate, amount_ml });
    fetchData(selectedDate);
  };

  const undoLast = async () => {
    if (!dateLogs.length) return;
    await supabase.from('water_logs').delete().eq('id', dateLogs[0].id);
    fetchData(selectedDate);
  };

  const saveTarget = async () => {
    if (!user) return;
    await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, water_target_ml: targetMl }, { onConflict: 'user_id' });
    setEditingTarget(false);
  };

  const chartData = useMemo(() => {
    const anchor = parseISO(selectedDate);
    return Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(anchor, 6 - i);
      const iso = format(d, 'yyyy-MM-dd');
      const total = logs
        .filter((l) => l.log_date === iso)
        .reduce((sum, l) => sum + l.amount_ml, 0);
      return { day: format(d, 'EEE'), ml: total };
    });
  }, [logs, selectedDate]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Water Tracker</h1>
          <p className="text-sm text-text-secondary">
            Stay hydrated with live daily tracking and weekly trends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
          <button
            onClick={() => setEditingTarget((e) => !e)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs text-text-secondary hover:text-text-primary"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Target: {targetMl} ml
          </button>
        </div>
      </div>

      {!isToday && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          Editing past water logs for{' '}
          <strong>{format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</strong>. Additions and
          undo actions apply to this date.
        </div>
      )}

      {editingTarget && (
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-bg-card p-4">
          <input
            type="number"
            min="500"
            step="100"
            value={targetMl}
            onChange={(e) => setTargetMl(Number(e.target.value))}
            className="w-32 rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <span className="text-xs text-text-secondary">ml / day</span>
          <button
            onClick={saveTarget}
            className="ml-auto rounded-xl bg-accent-forest px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            Save Target
          </button>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-bg-card p-6">
          <div className="relative h-56 w-36 overflow-hidden rounded-b-3xl rounded-t-lg border-2 border-accent/60 bg-bg">
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#344E41] via-[#588157] to-[#A3B18A] transition-all duration-500"
              style={{ height: `${pct}%` }}
            />
            <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
              <Droplets className="mb-1 h-6 w-6 text-[#F5F5F5] drop-shadow" />
              <span className="text-2xl font-bold text-[#F5F5F5] drop-shadow">{pct}%</span>
              <span className="text-[11px] text-[#DAD7CD] drop-shadow">
                {totalForDate} / {targetMl} ml
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {[250, 500, 750].map((ml) => (
              <button
                key={ml}
                onClick={() => addWater(ml)}
                className="inline-flex items-center gap-1 rounded-xl bg-accent-forest px-3.5 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-accent-sage"
              >
                <Plus className="h-3.5 w-3.5" />
                {ml} ml
              </button>
            ))}
            <button
              onClick={undoLast}
              disabled={!dateLogs.length}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-bg px-3 py-2 text-xs text-text-secondary hover:text-text-primary disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              type="number"
              min="50"
              step="50"
              value={customMl}
              onChange={(e) => setCustomMl(Number(e.target.value))}
              className="w-24 rounded-xl border border-border bg-bg px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <button
              onClick={() => addWater(customMl)}
              className="rounded-xl border border-border bg-bg-elevated px-3 py-1.5 text-xs hover:text-accent"
            >
              Add Custom
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-bg-card p-6">
          <h2 className="mb-4 text-sm font-semibold">
            {isToday ? 'Last 7 Days (ml)' : `7 Days Ending ${format(parseISO(selectedDate), 'MMM d')} (ml)`}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="day" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161D26',
                    border: '1px solid #252D38',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ml" fill="#A3B18A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}