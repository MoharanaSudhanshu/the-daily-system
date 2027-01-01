import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface StudyLog {
  id: string;
  log_date: string;
  subject: string;
  duration_minutes: number;
  units_completed: number;
  unit_label: string | null;
  notes: string | null;
}

export function StudyPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [form, setForm] = useState({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    subject: 'DSA',
    duration_minutes: 60,
    units_completed: 2,
    unit_label: 'problems',
    notes: '',
  });

  const fetchLogs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('study_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(40);
    if (data) setLogs(data as StudyLog[]);
  };

  useEffect(() => {
    fetchLogs();
  }, [user]);

  const totalMinutes = useMemo(
    () => logs.reduce((s, l) => s + l.duration_minutes, 0),
    [logs]
  );

  const addLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.subject.trim()) return;
    await supabase.from('study_logs').insert({
      user_id: user.id,
      log_date: form.log_date,
      subject: form.subject.trim(),
      duration_minutes: Number(form.duration_minutes) || 0,
      units_completed: Number(form.units_completed) || 0,
      unit_label: form.unit_label || 'units',
      notes: form.notes.trim() || null,
    });
    setForm({ ...form, notes: '' });
    fetchLogs();
  };

  const deleteLog = async (id: string) => {
    await supabase.from('study_logs').delete().eq('id', id);
    fetchLogs();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Study & Coding Tracker</h1>
          <p className="text-sm text-text-secondary">
            Track DSA, AI/ML, project work, and deep learning sessions.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-bg-card px-4 py-2 text-xs">
          Total logged:{' '}
          <span className="font-semibold text-accent">
            {(totalMinutes / 60).toFixed(1)} hrs
          </span>
        </div>
      </div>

      <form onSubmit={addLog} className="grid gap-3 rounded-2xl border border-border bg-bg-card p-5 sm:grid-cols-6">
        <input
          required
          placeholder="Subject (e.g., DSA, AI/ML)"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-2"
        />
        <input
          type="number"
          min="0"
          placeholder="Minutes"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          min="0"
          placeholder="Units"
          value={form.units_completed}
          onChange={(e) => setForm({ ...form, units_completed: Number(e.target.value) })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          placeholder="Label (problems)"
          value={form.unit_label}
          onChange={(e) => setForm({ ...form, unit_label: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          Log
        </button>
      </form>

      <div className="space-y-3">
        {logs.map((l) => (
          <div
            key={l.id}
            className="flex items-center justify-between rounded-2xl border border-border bg-bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium">{l.subject}</p>
                <p className="text-xs text-text-secondary">
                  {l.log_date} · {l.duration_minutes} min · {l.units_completed}{' '}
                  {l.unit_label || 'units'}
                </p>
              </div>
            </div>
            <button
              onClick={() => deleteLog(l.id)}
              className="rounded-lg p-2 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}