import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Dumbbell, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface FitnessLog {
  id: string;
  log_date: string;
  workout_type: string;
  duration_minutes: number;
  steps: number | null;
  weight_kg: number | null;
  notes: string | null;
}

export function FitnessPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<FitnessLog[]>([]);
  const [form, setForm] = useState({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    workout_type: 'Strength Training',
    duration_minutes: 45,
    steps: '',
    weight_kg: '',
    notes: '',
  });

  const fetchLogs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('fitness_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(30);
    if (data) setLogs(data as FitnessLog[]);
  };

  useEffect(() => {
    fetchLogs();
  }, [user]);

  const addLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.workout_type.trim()) return;
    await supabase.from('fitness_logs').insert({
      user_id: user.id,
      log_date: form.log_date,
      workout_type: form.workout_type.trim(),
      duration_minutes: Number(form.duration_minutes) || 0,
      steps: form.steps ? Number(form.steps) : null,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      notes: form.notes.trim() || null,
    });
    setForm({ ...form, notes: '', steps: '', weight_kg: '' });
    fetchLogs();
  };

  const deleteLog = async (id: string) => {
    if (!confirm('Delete this workout log?')) return;
    await supabase.from('fitness_logs').delete().eq('id', id);
    fetchLogs();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Fitness Tracker</h1>
        <p className="text-sm text-text-secondary">
          Log workouts, duration, daily steps, and body weight.
        </p>
      </div>

      <form onSubmit={addLog} className="grid gap-3 rounded-2xl border border-border bg-bg-card p-5 sm:grid-cols-3">
        <input
          type="date"
          value={form.log_date}
          onChange={(e) => setForm({ ...form, log_date: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          required
          placeholder="Workout type (e.g., Running, Push Day)"
          value={form.workout_type}
          onChange={(e) => setForm({ ...form, workout_type: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          min="0"
          placeholder="Duration (min)"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          min="0"
          placeholder="Steps (optional)"
          value={form.steps}
          onChange={(e) => setForm({ ...form, steps: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          step="0.1"
          placeholder="Weight kg (optional)"
          value={form.weight_kg}
          onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          Log Workout
        </button>
        <input
          placeholder="Exercise notes (optional)"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-3"
        />
      </form>

      <div className="space-y-3">
        {logs.map((l) => (
          <div
            key={l.id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Dumbbell className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium">{l.workout_type}</p>
                <p className="text-xs text-text-secondary">
                  {l.log_date} · {l.duration_minutes} min
                  {l.steps ? ` · ${l.steps.toLocaleString()} steps` : ''}
                  {l.weight_kg ? ` · ${l.weight_kg} kg` : ''}
                </p>
                {l.notes && <p className="mt-0.5 text-xs text-text-secondary">{l.notes}</p>}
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
        {logs.length === 0 && (
          <p className="rounded-2xl border border-border bg-bg-card p-6 text-center text-sm text-text-secondary">
            No workouts logged yet.
          </p>
        )}
      </div>
    </div>
  );
}