import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import {
  Dumbbell,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  AlertCircle,
  Loader2,
  Footprints,
  Scale,
  Timer,
  Flame,
  Search,
} from 'lucide-react';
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

const WORKOUT_PRESETS = [
  'Strength Training',
  'Running',
  'Walking',
  'Cycling',
  'Yoga',
  'HIIT',
];

function formatDisplayDate(iso: string): string {
  try {
    return format(parseISO(iso), 'EEE, MMM d, yyyy');
  } catch {
    return iso;
  }
}

export function FitnessPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<FitnessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    workout_type: 'Strength Training',
    duration_minutes: '45',
    steps: '',
    weight_kg: '',
    notes: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    log_date: '',
    workout_type: '',
    duration_minutes: '',
    steps: '',
    weight_kg: '',
    notes: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchLogs = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('fitness_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(60);

    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setLogs(data as FitnessLog[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    if (!user) return;

    setLoading(true);
    supabase
      .from('fitness_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setErrorMsg(error.message);
        else if (data) setLogs(data as FitnessLog[]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 4000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  const addLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.workout_type.trim()) {
      setErrorMsg('Please enter a workout type.');
      return;
    }

    const durationVal = form.duration_minutes === '' ? 0 : Math.max(0, Number(form.duration_minutes));
    const stepsVal = form.steps === '' ? null : Math.max(0, Math.round(Number(form.steps)));
    const weightVal = form.weight_kg === '' ? null : Number(form.weight_kg);

    if (weightVal !== null && (Number.isNaN(weightVal) || weightVal <= 0)) {
      setErrorMsg('Enter a valid positive weight in kg.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);

    const { error } = await supabase.from('fitness_logs').insert({
      user_id: user.id,
      log_date: form.log_date,
      workout_type: form.workout_type.trim(),
      duration_minutes: durationVal,
      steps: stepsVal,
      weight_kg: weightVal,
      notes: form.notes.trim() || null,
    });

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setForm((prev) => ({ ...prev, notes: '', steps: '', weight_kg: '' }));
    setStatusMsg('Workout logged.');
    fetchLogs();
  };

  const startEdit = (log: FitnessLog) => {
    setEditingId(log.id);
    setConfirmDeleteId(null);
    setEditForm({
      log_date: log.log_date,
      workout_type: log.workout_type,
      duration_minutes: String(log.duration_minutes),
      steps: log.steps !== null ? String(log.steps) : '',
      weight_kg: log.weight_kg !== null ? String(log.weight_kg) : '',
      notes: log.notes ?? '',
    });
  };

  const saveEdit = async (id: string) => {
    if (!editForm.workout_type.trim()) {
      setErrorMsg('Workout type cannot be empty.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);

    const { error } = await supabase
      .from('fitness_logs')
      .update({
        log_date: editForm.log_date,
        workout_type: editForm.workout_type.trim(),
        duration_minutes: editForm.duration_minutes === '' ? 0 : Math.max(0, Number(editForm.duration_minutes)),
        steps: editForm.steps === '' ? null : Math.max(0, Math.round(Number(editForm.steps))),
        weight_kg: editForm.weight_kg === '' ? null : Number(editForm.weight_kg),
        notes: editForm.notes.trim() || null,
      })
      .eq('id', id);

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setEditingId(null);
    setStatusMsg('Workout updated.');
    fetchLogs();
  };

  const deleteLog = async (id: string) => {
    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase.from('fitness_logs').delete().eq('id', id);
    setBusy(false);
    setConfirmDeleteId(null);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setLogs((prev) => prev.filter((l) => l.id !== id));
    setStatusMsg('Workout deleted.');
  };

  const stats = useMemo(() => {
    const totalMinutes = logs.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);
    const stepEntries = logs.filter((l) => l.steps !== null && l.steps > 0);
    const totalSteps = stepEntries.reduce((sum, l) => sum + (l.steps || 0), 0);
    const avgSteps = stepEntries.length > 0 ? Math.round(totalSteps / stepEntries.length) : 0;

    const weightEntries = logs.filter((l) => l.weight_kg !== null && l.weight_kg > 0);
    const latestWeight = weightEntries[0]?.weight_kg ?? null;
    const prevWeight = weightEntries[1]?.weight_kg ?? null;
    const weightDelta =
      latestWeight !== null && prevWeight !== null ? +(latestWeight - prevWeight).toFixed(1) : null;

    return {
      count: logs.length,
      totalHrs: (totalMinutes / 60).toFixed(1),
      avgSteps,
      latestWeight,
      weightDelta,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.workout_type.toLowerCase().includes(q) ||
        (l.notes && l.notes.toLowerCase().includes(q)) ||
        l.log_date.includes(q)
    );
  }, [logs, searchQuery]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
          Fitness Tracker
        </h1>
        <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
          Log workouts, duration, daily steps, and body weight.
        </p>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-4 py-2.5 text-xs font-medium text-[#2f5d4b] dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss message">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Workouts Logged</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#4a7859] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : stats.count}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">Recent sessions</p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Total Time</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]">
              <Timer className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.totalHrs}h`}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">Across logged workouts</p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Avg Steps</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8f1f8] text-[#3b6a8c] dark:bg-[#1a2834] dark:text-[#9cc5e3]">
              <Footprints className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : stats.avgSteps > 0 ? stats.avgSteps.toLocaleString() : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">Per logged step entry</p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Latest Weight</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
              <Scale className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : stats.latestWeight !== null ? `${stats.latestWeight} kg` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            {stats.weightDelta !== null
              ? `${stats.weightDelta > 0 ? '+' : ''}${stats.weightDelta} kg vs previous`
              : 'No prior weigh-in'}
          </p>
        </div>
      </div>

      {/* Add Workout Form */}
      <form
        onSubmit={addLog}
        className="space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            Log a Workout
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {WORKOUT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, workout_type: preset }))}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  form.workout_type === preset
                    ? 'bg-[#7c5c3e] text-white'
                    : 'border border-[#dfd8cb] bg-white text-[#5e5246] hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="date"
            value={form.log_date}
            onChange={(e) => setForm({ ...form, log_date: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <input
            required
            placeholder="Workout type (e.g., Running, Push Day)"
            value={form.workout_type}
            onChange={(e) => setForm({ ...form, workout_type: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <input
            type="number"
            min="0"
            placeholder="Duration (min)"
            value={form.duration_minutes}
            onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <input
            type="number"
            min="0"
            placeholder="Steps (optional)"
            value={form.steps}
            onChange={(e) => setForm({ ...form, steps: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            placeholder="Weight kg (optional)"
            value={form.weight_kg}
            onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4a7859] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3d664a] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Log Workout
          </button>
          <input
            placeholder="Exercise notes, sets/reps, or how you felt (optional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-3"
          />
        </div>
      </form>

      {/* Search Bar */}
      {logs.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9488]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search workouts, dates, or notes..."
            className="w-full rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] py-2.5 pl-10 pr-4 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
          />
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] py-14 text-sm text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading workout history...
        </div>
      )}

      {/* Workout History List */}
      {!loading && (
        <div className="space-y-3">
          {filteredLogs.map((l) => {
            const isEditing = editingId === l.id;

            return (
              <div
                key={l.id}
                className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm transition hover:border-[#c9bcaa] dark:border-white/10 dark:bg-[#161c18]"
              >
                {isEditing ? (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="date"
                      value={editForm.log_date}
                      onChange={(e) => setEditForm({ ...editForm, log_date: e.target.value })}
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411]"
                    />
                    <input
                      value={editForm.workout_type}
                      onChange={(e) => setEditForm({ ...editForm, workout_type: e.target.value })}
                      placeholder="Workout type"
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs dark:border-white/15 dark:bg-[#0f1411]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={editForm.duration_minutes}
                      onChange={(e) => setEditForm({ ...editForm, duration_minutes: e.target.value })}
                      placeholder="Duration (min)"
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={editForm.steps}
                      onChange={(e) => setEditForm({ ...editForm, steps: e.target.value })}
                      placeholder="Steps"
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411]"
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={editForm.weight_kg}
                      onChange={(e) => setEditForm({ ...editForm, weight_kg: e.target.value })}
                      placeholder="Weight kg"
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(l.id)}
                        disabled={busy}
                        className="flex-1 rounded-xl bg-[#4a7859] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs text-[#7c7063] dark:border-white/15 dark:bg-white/5"
                      >
                        Cancel
                      </button>
                    </div>
                    <input
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      placeholder="Notes"
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs dark:border-white/15 dark:bg-[#0f1411] sm:col-span-3"
                    />
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
                        <Dumbbell className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                          {l.workout_type}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-[#7c7063] dark:text-[#a69e92]">
                          <span>{formatDisplayDate(l.log_date)}</span>
                          <span>·</span>
                          <span>{l.duration_minutes} min</span>
                          {l.steps !== null && l.steps > 0 && (
                            <>
                              <span>·</span>
                              <span>{l.steps.toLocaleString()} steps</span>
                            </>
                          )}
                          {l.weight_kg !== null && l.weight_kg > 0 && (
                            <>
                              <span>·</span>
                              <span>{l.weight_kg} kg</span>
                            </>
                          )}
                        </p>
                        {l.notes && (
                          <p className="mt-1 text-xs leading-relaxed text-[#5e5246] dark:text-[#c9c2b8]">
                            {l.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {confirmDeleteId === l.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => deleteLog(l.id)}
                            disabled={busy}
                            className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-1.5 text-xs text-[#7c7063] dark:border-white/15 dark:bg-white/5"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(l)}
                            className="rounded-lg p-2 text-[#7c7063] transition hover:bg-[#efe5d8] hover:text-[#2e241d] dark:hover:bg-white/10"
                            title="Edit workout"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(l.id)}
                            className="rounded-lg p-2 text-[#7c7063] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                            title="Delete workout"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredLogs.length === 0 && (
            <div className="rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-12 text-center text-sm text-[#7c7063] dark:border-white/15 dark:bg-[#161c18]">
              {searchQuery
                ? `No workouts match "${searchQuery}".`
                : 'No workouts logged yet. Use the form above to record your first session.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}