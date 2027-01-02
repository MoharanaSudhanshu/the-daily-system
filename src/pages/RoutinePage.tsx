import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Plus,
  Trash2,
  Check,
  Edit3,
  Copy,
  X,
  AlertCircle,
  Loader2,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Routine, RoutineActivity } from '@/types/calendar';

const WEEKDAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
];

const CATEGORIES = [
  { name: 'Focus', bg: 'bg-[#e8f1f8] dark:bg-[#1a2834]', text: 'text-[#3b6a8c] dark:text-[#9cc5e3]', dot: '#7eaed3' },
  { name: 'Health', bg: 'bg-[#e8f1eb] dark:bg-[#1a2b20]', text: 'text-[#3e6b4d] dark:text-[#9ccca9]', dot: '#7aa68b' },
  { name: 'Learning', bg: 'bg-[#ececf7] dark:bg-[#212238]', text: 'text-[#525694] dark:text-[#b4b7ea]', dot: '#8f93c9' },
  { name: 'Creative', bg: 'bg-[#f7e9ef] dark:bg-[#331f27]', text: 'text-[#8c4b6a] dark:text-[#e3a8c4]', dot: '#d184a1' },
  { name: 'Admin', bg: 'bg-[#f7ebe4] dark:bg-[#33241d]', text: 'text-[#8c5238] dark:text-[#e3b098]', dot: '#d48b6c' },
  { name: 'Rest', bg: 'bg-[#f5efe8] dark:bg-[#2e261f]', text: 'text-[#755c38] dark:text-[#d9bfa0]', dot: '#c9a684' },
];

function getCategoryStyle(category?: string | null) {
  return CATEGORIES.find((c) => c.name === category) ?? CATEGORIES[0];
}

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatDuration(start: string, end: string): string {
  const diff = toMinutes(end) - toMinutes(start);
  if (diff <= 0) return '0m';
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

function formatTime12h(timeStr: string): string {
  const [hRaw, mRaw] = timeStr.slice(0, 5).split(':').map(Number);
  const h = hRaw ?? 0;
  const m = String(mRaw ?? 0).padStart(2, '0');
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function RoutinePage() {
  const { user } = useAuth();
  const todayIso = useMemo(() => getTodayIso(), []);
  const todayWeekday = useMemo(() => new Date().getDay(), []);
  const storageKey = `daily_system_routine_done_${todayIso}`;

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activities, setActivities] = useState<RoutineActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [newRoutineName, setNewRoutineName] = useState('');
  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [confirmDeleteRoutineId, setConfirmDeleteRoutineId] = useState<string | null>(null);

  const [actForm, setActForm] = useState({
    title: '',
    start_time: '06:00',
    end_time: '07:00',
    category: 'Focus',
  });

  const [editingActId, setEditingActId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    start_time: '06:00',
    end_time: '07:00',
    category: 'Focus',
  });

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [nowMinutes, setNowMinutes] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Update "now" clock indicator every minute
  useEffect(() => {
    const timer = setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Auto-dismiss status banner
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 4000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  const loadData = async () => {
    if (!user) return;
    const [rRes, aRes] = await Promise.all([
      supabase.from('routines').select('*').order('sort_order', { ascending: true }),
      supabase.from('routine_activities').select('*').order('start_time', { ascending: true }),
    ]);

    if (rRes.error) setErrorMsg(rRes.error.message);
    if (aRes.error) setErrorMsg(aRes.error.message);

    const list = (rRes.data || []) as Routine[];
    setRoutines(list);
    setSelectedId((prev) => {
      if (prev && list.some((r) => r.id === prev)) return prev;
      // Default to the first routine active today, or the first routine overall
      const activeToday = list.find((r) => r.active_weekdays?.includes(todayWeekday));
      return activeToday?.id ?? list[0]?.id ?? null;
    });
    if (aRes.data) setActivities(aRes.data as RoutineActivity[]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const toggleComplete = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const createRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newRoutineName.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('routines')
      .insert({
        user_id: user.id,
        name: newRoutineName.trim(),
        active_weekdays: [1, 2, 3, 4, 5],
        sort_order: routines.length,
      })
      .select()
      .single();

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setNewRoutineName('');
    setShowAddRoutine(false);
    if (data) setSelectedId((data as Routine).id);
    setStatusMsg('New routine created.');
    loadData();
  };

  const duplicateRoutine = async (routine: Routine) => {
    if (!user) return;
    setBusy(true);
    setErrorMsg(null);

    const { data: newRoutine, error: rErr } = await supabase
      .from('routines')
      .insert({
        user_id: user.id,
        name: `${routine.name} (Copy)`,
        active_weekdays: routine.active_weekdays,
        sort_order: routines.length,
      })
      .select()
      .single();

    if (rErr || !newRoutine) {
      setBusy(false);
      setErrorMsg(rErr?.message ?? 'Could not duplicate routine.');
      return;
    }

    const toClone = activities.filter((a) => a.routine_id === routine.id);
    if (toClone.length > 0) {
      await supabase.from('routine_activities').insert(
        toClone.map((a) => ({
          user_id: user.id,
          routine_id: (newRoutine as Routine).id,
          title: a.title,
          start_time: a.start_time,
          end_time: a.end_time,
          category: a.category,
        }))
      );
    }

    setBusy(false);
    setSelectedId((newRoutine as Routine).id);
    setStatusMsg(`Duplicated "${routine.name}".`);
    loadData();
  };

  const toggleWeekday = async (routine: Routine, day: number) => {
    const activeWeekdays = routine.active_weekdays ?? [];
    const exists = activeWeekdays.includes(day);
    const next = exists
      ? activeWeekdays.filter((d) => d !== day)
      : [...activeWeekdays, day];

    // Optimistic UI update
    setRoutines((prev) => prev.map((r) => (r.id === routine.id ? { ...r, active_weekdays: next } : r)));

    const { error } = await supabase
      .from('routines')
      .update({ active_weekdays: next })
      .eq('id', routine.id);

    if (error) {
      setErrorMsg(error.message);
      loadData();
    }
  };

  const addActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedId || !actForm.title.trim()) return;
    if (toMinutes(actForm.end_time) <= toMinutes(actForm.start_time)) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase.from('routine_activities').insert({
      user_id: user.id,
      routine_id: selectedId,
      title: actForm.title.trim(),
      start_time: actForm.start_time,
      end_time: actForm.end_time,
      category: actForm.category,
    });

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    // Smart auto-advance next start time to previous end time
    const nextStart = actForm.end_time;
    const nextEndMins = Math.min(23 * 60 + 59, toMinutes(nextStart) + 60);
    const nextEnd = `${String(Math.floor(nextEndMins / 60)).padStart(2, '0')}:${String(nextEndMins % 60).padStart(2, '0')}`;

    setActForm({
      ...actForm,
      title: '',
      start_time: nextStart,
      end_time: nextEnd,
    });
    setStatusMsg('Time block added.');
    loadData();
  };

  const startEdit = (act: RoutineActivity) => {
    setEditingActId(act.id);
    setEditForm({
      title: act.title,
      start_time: act.start_time.slice(0, 5),
      end_time: act.end_time.slice(0, 5),
      category: act.category || 'Focus',
    });
  };

  const saveEdit = async (id: string) => {
    if (!editForm.title.trim()) return;
    if (toMinutes(editForm.end_time) <= toMinutes(editForm.start_time)) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase
      .from('routine_activities')
      .update({
        title: editForm.title.trim(),
        start_time: editForm.start_time,
        end_time: editForm.end_time,
        category: editForm.category,
      })
      .eq('id', id);

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setEditingActId(null);
    setStatusMsg('Time block updated.');
    loadData();
  };

  const deleteActivity = async (id: string) => {
    setActivities((prev) => prev.filter((a) => a.id !== id));
    const { error } = await supabase.from('routine_activities').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      loadData();
    }
  };

  const deleteRoutine = async (id: string) => {
    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase.from('routines').delete().eq('id', id);
    setBusy(false);
    setConfirmDeleteRoutineId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setStatusMsg('Routine deleted.');
    loadData();
  };

  const activeRoutine = routines.find((r) => r.id === selectedId) || null;
  const currentActivities = useMemo(
    () =>
      activities
        .filter((a) => a.routine_id === selectedId)
        .sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time)),
    [activities, selectedId]
  );

  const isActiveToday = activeRoutine?.active_weekdays?.includes(todayWeekday) ?? false;

  const totalScheduledMins = useMemo(
    () =>
      currentActivities.reduce(
        (sum, act) => sum + Math.max(0, toMinutes(act.end_time) - toMinutes(act.start_time)),
        0
      ),
    [currentActivities]
  );
  const totalHrsLabel = `${Math.floor(totalScheduledMins / 60)}h ${totalScheduledMins % 60 > 0 ? `${totalScheduledMins % 60}m` : ''}`.trim();

  const doneCount = currentActivities.filter((a) => completedIds.includes(a.id)).length;
  const progressPct =
    currentActivities.length > 0 ? Math.round((doneCount / currentActivities.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
            Daily Routine
          </h1>
          <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
            Design calm, structured weekday, weekend, or deep-work timelines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddRoutine((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#7c5c3e] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32]"
        >
          {showAddRoutine ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showAddRoutine ? 'Close' : 'New Routine'}
        </button>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-4 py-2.5 text-xs font-medium text-[#2f5d4b] dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss">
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
            <AlertCircle className="h-4 w-4" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* New Routine Inline Form */}
      {showAddRoutine && (
        <form
          onSubmit={createRoutine}
          className="flex flex-wrap gap-2.5 rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]"
        >
          <input
            required
            autoFocus
            value={newRoutineName}
            onChange={(e) => setNewRoutineName(e.target.value)}
            placeholder="Routine name (e.g., Weekday Focus, Sunday Reset)..."
            className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4a7859] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#3d664a] disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Create Routine
          </button>
        </form>
      )}

      {/* Routine Tabs */}
      {routines.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {routines.map((r) => {
            const active = selectedId === r.id;
            const runsToday = r.active_weekdays?.includes(todayWeekday) ?? false;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedId(r.id);
                  setEditingActId(null);
                  setConfirmDeleteRoutineId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                    : 'border-[#e6dfd3] bg-[#faf7f0] text-[#5e5246] hover:border-[#c9bcaa] hover:text-[#2e241d] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]'
                }`}
              >
                <span>{r.name}</span>
                {runsToday && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[#d8f3dc]' : 'bg-[#588157]'}`}
                    title="Active today"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] py-16 text-sm text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading your routines...
        </div>
      )}

      {/* Empty State */}
      {!loading && routines.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-16 text-center dark:border-white/15 dark:bg-[#161c18]">
          <CalendarDays className="mb-3 h-10 w-10 text-[#9e9488]" />
          <h2 className="font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            No routines yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#7c7063] dark:text-[#a69e92]">
            Create your first routine to map out mornings, deep work blocks, and evening wind-downs.
          </p>
          <button
            type="button"
            onClick={() => setShowAddRoutine(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#7c5c3e] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#6a4d32]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Routine
          </button>
        </div>
      )}

      {/* Active Routine Card */}
      {!loading && activeRoutine && (
        <div className="space-y-6 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          {/* Routine Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#ece5d9] pb-5 dark:border-white/10 sm:flex-row sm:items-start">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                  {activeRoutine.name}
                </h2>
                {isActiveToday && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f1eb] px-2.5 py-0.5 text-[10px] font-semibold text-[#3e6b4d] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
                    <Sparkles className="h-3 w-3" />
                    Active today
                  </span>
                )}
                <span className="rounded-full bg-[#efe5d8] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
                  {currentActivities.length} blocks · {totalHrsLabel || '0m'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => {
                  const selected = (activeRoutine.active_weekdays ?? []).includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleWeekday(activeRoutine, d.value)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        selected
                          ? 'bg-[#4a7859] text-white shadow-sm'
                          : 'border border-[#dfd8cb] bg-white text-[#7c7063] hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => duplicateRoutine(activeRoutine)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#5e5246] transition hover:border-[#7c5c3e] hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]"
                title="Duplicate routine"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </button>

              {confirmDeleteRoutineId === activeRoutine.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => deleteRoutine(activeRoutine.id)}
                    disabled={busy}
                    className="rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteRoutineId(null)}
                    className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs text-[#7c7063] dark:border-white/15 dark:bg-white/5"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRoutineId(activeRoutine.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>

          {/* Daily Completion Progress Bar */}
          {currentActivities.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#5e5246] dark:text-[#c9c2b8]">
                  Today&apos;s progress
                </span>
                <span className="tabular-nums font-semibold text-[#7c5c3e] dark:text-[#d8c3ab]">
                  {doneCount} of {currentActivities.length} done ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#588157] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Add Time Block Form */}
          <form
            onSubmit={addActivity}
            className="grid gap-2.5 rounded-2xl border border-[#ece5d9] bg-white/75 p-4 dark:border-white/10 dark:bg-white/5 sm:grid-cols-12"
          >
            <input
              required
              placeholder="Activity title (e.g., Morning walk, Deep work)..."
              value={actForm.title}
              onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
              className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-4"
            />
            <select
              value={actForm.category}
              onChange={(e) => setActForm({ ...actForm, category: e.target.value })}
              className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-2"
            >
              {CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={actForm.start_time}
              onChange={(e) => setActForm({ ...actForm, start_time: e.target.value })}
              className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-2 text-xs tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-2"
            />
            <input
              type="time"
              value={actForm.end_time}
              onChange={(e) => setActForm({ ...actForm, end_time: e.target.value })}
              className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-2 text-xs tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-2"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#7c5c3e] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:opacity-50 sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Block
            </button>
          </form>

          {/* Chronological Timeline */}
          <div className="relative space-y-3 border-l-2 border-[#e0d8c8] pl-6 dark:border-white/15">
            {currentActivities.map((act) => {
              const cat = getCategoryStyle(act.category);
              const done = completedIds.includes(act.id);
              const isNow =
                isActiveToday &&
                nowMinutes >= toMinutes(act.start_time) &&
                nowMinutes < toMinutes(act.end_time);
              const isEditing = editingActId === act.id;

              return (
                <div
                  key={act.id}
                  className={`group relative rounded-2xl border p-4 transition ${
                    isNow
                      ? 'border-[#7c5c3e] bg-white shadow-md dark:border-[#a3b18a] dark:bg-[#1e2620]'
                      : 'border-[#e6dfd3] bg-white/85 hover:border-[#c9bcaa] dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  {/* Timeline Node Dot */}
                  <span
                    className={`absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-[#faf7f0] dark:border-[#161c18] ${
                      isNow ? 'animate-pulse ring-4 ring-[#7c5c3e]/20' : ''
                    }`}
                    style={{ backgroundColor: done ? '#588157' : cat.dot }}
                  />

                  {isEditing ? (
                    <div className="grid gap-2.5 sm:grid-cols-12">
                      <input
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        className="rounded-xl border border-[#dfd8cb] bg-[#faf7f0] px-3 py-1.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/15 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-4"
                      />
                      <select
                        value={editForm.category}
                        onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        className="rounded-xl border border-[#dfd8cb] bg-[#faf7f0] px-2.5 py-1.5 text-xs text-[#2e241d] outline-none dark:border-white/15 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-2"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={editForm.start_time}
                        onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
                        className="rounded-xl border border-[#dfd8cb] bg-[#faf7f0] px-2 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411] sm:col-span-2"
                      />
                      <input
                        type="time"
                        value={editForm.end_time}
                        onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
                        className="rounded-xl border border-[#dfd8cb] bg-[#faf7f0] px-2 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411] sm:col-span-2"
                      />
                      <div className="flex items-center gap-1.5 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(act.id)}
                          className="flex-1 rounded-xl bg-[#4a7859] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingActId(null)}
                          className="rounded-xl border border-[#dfd8cb] p-1.5 text-[#7c7063]"
                          aria-label="Cancel edit"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleComplete(act.id)}
                          aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                            done
                              ? 'border-[#588157] bg-[#588157] text-white'
                              : 'border-[#c9bcaa] bg-[#faf7f0] text-transparent hover:border-[#7c5c3e] dark:border-white/20 dark:bg-white/5'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`truncate font-serif text-base font-medium text-[#2e241d] dark:text-[#f5f2eb] ${
                                done ? 'line-through opacity-55' : ''
                              }`}
                            >
                              {act.title}
                            </p>
                            {isNow && (
                              <span className="rounded-full bg-[#7c5c3e] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                                Now
                              </span>
                            )}
                            {act.category && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cat.bg} ${cat.text}`}
                              >
                                {act.category}
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-[#7c7063] dark:text-[#a69e92]">
                            <Clock className="h-3 w-3" />
                            <span>
                              {formatTime12h(act.start_time)} – {formatTime12h(act.end_time)}
                            </span>
                            <span className="text-[#b8afa2]">·</span>
                            <span>{formatDuration(act.start_time, act.end_time)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => startEdit(act)}
                          className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-[#efe5d8] hover:text-[#2e241d] dark:hover:bg-white/10"
                          title="Edit block"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteActivity(act.id)}
                          className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                          title="Delete block"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {currentActivities.length === 0 && (
              <p className="rounded-2xl border border-dashed border-[#d6cfc2] bg-white/50 px-4 py-6 text-center text-xs text-[#7c7063] dark:border-white/15 dark:bg-white/5">
                No time blocks yet for this routine. Use the form above to add your first block.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}