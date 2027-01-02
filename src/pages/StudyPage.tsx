import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { BookOpen, Plus, Trash2, Pencil, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { DateNavigator } from '@/components/ui/DateNavigator';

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
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    subject: 'DSA',
    duration_minutes: 60,
    units_completed: 2,
    unit_label: 'problems',
    notes: '',
  });

  const isToday = selectedDate === todayStr;

  const fetchLogs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('study_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(50);
    if (data) setLogs(data as StudyLog[]);
  };

  useEffect(() => {
    fetchLogs();
  }, [user]);

  const totalMinutes = useMemo(
    () => logs.reduce((s, l) => s + l.duration_minutes, 0),
    [logs]
  );

  const selectedDateMinutes = useMemo(
    () =>
      logs
        .filter((l) => l.log_date === selectedDate)
        .reduce((s, l) => s + l.duration_minutes, 0),
    [logs, selectedDate]
  );

  const resetForm = () => {
    setEditingId(null);
    setForm({
      subject: 'DSA',
      duration_minutes: 60,
      units_completed: 2,
      unit_label: 'problems',
      notes: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.subject.trim()) return;

    const payload = {
      user_id: user.id,
      log_date: selectedDate,
      subject: form.subject.trim(),
      duration_minutes: Number(form.duration_minutes) || 0,
      units_completed: Number(form.units_completed) || 0,
      unit_label: form.unit_label || 'units',
      notes: form.notes.trim() || null,
    };

    if (editingId) {
      await supabase.from('study_logs').update(payload).eq('id', editingId);
    } else {
      await supabase.from('study_logs').insert(payload);
    }

    resetForm();
    fetchLogs();
  };

  const startEdit = (log: StudyLog) => {
    setSelectedDate(log.log_date);
    setEditingId(log.id);
    setForm({
      subject: log.subject,
      duration_minutes: log.duration_minutes,
      units_completed: log.units_completed,
      unit_label: log.unit_label || 'units',
      notes: log.notes || '',
    });
  };

  const deleteLog = async (id: string) => {
    await supabase.from('study_logs').delete().eq('id', id);
    if (editingId === id) resetForm();
    fetchLogs();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Study &amp; Coding Tracker</h1>
          <p className="text-sm text-text-secondary">
            Track DSA, AI/ML, project work, and deep learning sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
          <div className="rounded-xl border border-border bg-bg-card px-4 py-2 text-xs">
            Total logged:{' '}
            <span className="font-semibold text-accent">
              {(totalMinutes / 60).toFixed(1)} hrs
            </span>
          </div>
        </div>
      </div>

      {!isToday && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          {editingId ? 'Editing session on ' : 'Logging study session for '}
          <strong>{format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</strong>
          {' · '}
          {(selectedDateMinutes / 60).toFixed(1)} hrs logged on this day.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-2xl border border-border bg-bg-card p-5 sm:grid-cols-6"
      >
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
        <div className="flex gap-1.5">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Update' : 'Log'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              title="Cancel edit"
              className="rounded-xl border border-border bg-bg px-2.5 py-2 text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {logs.map((l) => (
          <div
            key={l.id}
            className={`flex items-center justify-between rounded-2xl border p-4 transition ${
              l.log_date === selectedDate
                ? 'border-accent/40 bg-accent/5'
                : 'border-border bg-bg-card'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium">{l.subject}</p>
                <p className="text-xs text-text-secondary">
                  {format(parseISO(l.log_date), 'MMM d, yyyy')} · {l.duration_minutes} min ·{' '}
                  {l.units_completed} {l.unit_label || 'units'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => startEdit(l)}
                title="Edit session"
                className="rounded-lg p-2 text-text-secondary hover:bg-accent/10 hover:text-accent"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => deleteLog(l.id)}
                title="Delete session"
                className="rounded-lg p-2 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}