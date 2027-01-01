import { useEffect, useState } from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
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

export function RoutinePage() {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activities, setActivities] = useState<RoutineActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [actForm, setActForm] = useState({
    title: '',
    start_time: '06:00',
    end_time: '07:00',
    category: 'Focus',
  });

  const loadData = async () => {
    if (!user) return;
    const [rRes, aRes] = await Promise.all([
      supabase.from('routines').select('*').order('sort_order', { ascending: true }),
      supabase.from('routine_activities').select('*').order('start_time', { ascending: true }),
    ]);
    const list = (rRes.data || []) as Routine[];
    setRoutines(list);
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    if (aRes.data) setActivities(aRes.data as RoutineActivity[]);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const createRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newRoutineName.trim()) return;
    const { data } = await supabase
      .from('routines')
      .insert({
        user_id: user.id,
        name: newRoutineName.trim(),
        active_weekdays: [1, 2, 3, 4, 5],
        sort_order: routines.length,
      })
      .select()
      .single();
    setNewRoutineName('');
    if (data) setSelectedId((data as Routine).id);
    loadData();
  };

  const toggleWeekday = async (routine: Routine, day: number) => {
    const exists = routine.active_weekdays.includes(day);
    const next = exists
      ? routine.active_weekdays.filter((d) => d !== day)
      : [...routine.active_weekdays, day];
    await supabase.from('routines').update({ active_weekdays: next }).eq('id', routine.id);
    loadData();
  };

  const addActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedId || !actForm.title.trim()) return;
    await supabase.from('routine_activities').insert({
      user_id: user.id,
      routine_id: selectedId,
      title: actForm.title.trim(),
      start_time: actForm.start_time,
      end_time: actForm.end_time,
      category: actForm.category,
    });
    setActForm({ ...actForm, title: '' });
    loadData();
  };

  const deleteActivity = async (id: string) => {
    await supabase.from('routine_activities').delete().eq('id', id);
    loadData();
  };

  const deleteRoutine = async (id: string) => {
    if (!confirm('Delete this routine and all its activities?')) return;
    await supabase.from('routines').delete().eq('id', id);
    setSelectedId(null);
    loadData();
  };

  const activeRoutine = routines.find((r) => r.id === selectedId) || null;
  const currentActivities = activities.filter((a) => a.routine_id === selectedId);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Daily Routine Planner</h1>
        <p className="text-sm text-text-secondary">
          Design structured weekday, weekend, or deep-work timelines.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {routines.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedId(r.id)}
            className={`rounded-xl px-4 py-2 text-xs font-medium transition ${
              selectedId === r.id
                ? 'bg-accent/20 text-accent'
                : 'border border-border bg-bg-card text-text-secondary hover:text-text-primary'
            }`}
          >
            {r.name}
          </button>
        ))}

        <form onSubmit={createRoutine} className="flex items-center gap-2">
          <input
            value={newRoutineName}
            onChange={(e) => setNewRoutineName(e.target.value)}
            placeholder="New routine name..."
            className="rounded-xl border border-border bg-bg-card px-3 py-2 text-xs outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-accent-forest px-3 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>

      {activeRoutine && (
        <div className="space-y-5 rounded-2xl border border-border bg-bg-card p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">{activeRoutine.name}</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => toggleWeekday(activeRoutine, d.value)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      activeRoutine.active_weekdays.includes(d.value)
                        ? 'bg-accent/20 text-accent'
                        : 'bg-bg text-text-secondary'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => deleteRoutine(activeRoutine.id)}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Routine
            </button>
          </div>

          <form onSubmit={addActivity} className="grid gap-2 sm:grid-cols-5">
            <input
              required
              placeholder="Activity title"
              value={actForm.title}
              onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
              className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-2"
            />
            <input
              type="time"
              value={actForm.start_time}
              onChange={(e) => setActForm({ ...actForm, start_time: e.target.value })}
              className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <input
              type="time"
              value={actForm.end_time}
              onChange={(e) => setActForm({ ...actForm, end_time: e.target.value })}
              className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
            >
              Add Block
            </button>
          </form>

          <div className="space-y-3 border-l border-border pl-5">
            {currentActivities.map((act) => (
              <div
                key={act.id}
                className="relative flex items-center justify-between rounded-xl border border-border bg-bg p-3.5"
              >
                <span className="absolute -left-[25px] h-2.5 w-2.5 rounded-full bg-accent" />
                <div>
                  <p className="text-sm font-medium">{act.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary">
                    <Clock className="h-3 w-3" />
                    {act.start_time.slice(0, 5)} – {act.end_time.slice(0, 5)}
                    {act.category && <span>· {act.category}</span>}
                  </p>
                </div>
                <button
                  onClick={() => deleteActivity(act.id)}
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {currentActivities.length === 0 && (
              <p className="text-xs text-text-secondary">No time blocks yet for this routine.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}