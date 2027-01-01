import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Archive,
  RotateCcw,
  Copy,
  Pause,
  Play,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Habit, HabitLog } from '@/types/database';
import { HabitModal, HabitFormValues } from '@/components/habits/HabitModal';

const STARTER_TEMPLATES = [
  'Practice DSA',
  'Learn AI/ML',
  'Exercise',
  'Drink 3L water',
  'Read books',
  'Deep work',
  'Sleep 8 hours',
  'Journaling',
];

export function HabitsPage() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [todayLogs, setTodayLogs] = useState<Record<string, HabitLog>>({});
  const [filter, setFilter] = useState<'active' | 'paused' | 'archived'>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [loading, setLoading] = useState(true);

  const today = format(new Date(), 'yyyy-MM-dd');

  const fetchAll = async () => {
    if (!user) return;
    setLoading(true);
    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').order('sort_order', { ascending: true }),
      supabase.from('habit_logs').select('*').eq('log_date', today),
    ]);
    if (habitsRes.data) setHabits(habitsRes.data as Habit[]);
    if (logsRes.data) {
      const map: Record<string, HabitLog> = {};
      (logsRes.data as HabitLog[]).forEach((l) => {
        map[l.habit_id] = l;
      });
      setTodayLogs(map);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, [user]);

  const handleSave = async (values: HabitFormValues) => {
    if (!user) return;
    const payload = {
      user_id: user.id,
      name: values.name,
      description: values.description || null,
      color: values.color,
      habit_type: values.habit_type,
      target_value: values.target_value,
      target_unit: values.target_unit || null,
      start_date: values.start_date,
      end_date: values.end_date || null,
      frequency: values.frequency,
      selected_weekdays: values.selected_weekdays,
      priority: values.priority,
    };

    if (editingHabit) {
      await supabase.from('habits').update(payload).eq('id', editingHabit.id);
    } else {
      await supabase.from('habits').insert({ ...payload, sort_order: habits.length });
    }
    setModalOpen(false);
    setEditingHabit(null);
    fetchAll();
  };

  const toggleTodayCompletion = async (habit: Habit) => {
    if (!user) return;
    const existing = todayLogs[habit.id];
    const isCompleted = existing?.status === 'completed';

    await supabase.from('habit_logs').upsert(
      {
        user_id: user.id,
        habit_id: habit.id,
        log_date: today,
        completed_value: isCompleted ? 0 : habit.target_value,
        target_snapshot: habit.target_value,
        status: isCompleted ? 'incomplete' : 'completed',
      },
      { onConflict: 'habit_id,log_date' }
    );
    fetchAll();
  };

  const updateStatus = async (id: string, status: 'active' | 'paused' | 'archived') => {
    await supabase.from('habits').update({ status }).eq('id', id);
    fetchAll();
  };

  const duplicateHabit = async (habit: Habit) => {
    if (!user) return;
    await supabase.from('habits').insert({
      user_id: user.id,
      name: `${habit.name} (Copy)`,
      description: habit.description,
      color: habit.color,
      habit_type: habit.habit_type,
      target_value: habit.target_value,
      target_unit: habit.target_unit,
      start_date: today,
      frequency: habit.frequency,
      selected_weekdays: habit.selected_weekdays,
      priority: habit.priority,
      sort_order: habits.length,
    });
    fetchAll();
  };

  const deleteHabit = async (habit: Habit) => {
    if (!confirm(`Permanently delete "${habit.name}" and its logs? Consider archiving instead.`)) {
      return;
    }
    await supabase.from('habits').delete().eq('id', habit.id);
    fetchAll();
  };

  const addTemplate = async (name: string) => {
    if (!user) return;
    await supabase.from('habits').insert({
      user_id: user.id,
      name,
      habit_type: 'binary',
      target_value: 1,
      start_date: today,
      frequency: 'daily',
      selected_weekdays: [1, 2, 3, 4, 5, 6, 0],
      priority: 'medium',
      sort_order: habits.length,
    });
    fetchAll();
  };

  const filtered = habits.filter((h) => h.status === filter);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Habits</h1>
          <p className="text-sm text-text-secondary">
            Build, customize, pause, archive, or delete any habit.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          New Habit
        </button>
      </div>

      <div className="flex gap-2">
        {(['active', 'paused', 'archived'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`rounded-xl px-4 py-1.5 text-xs font-medium capitalize transition ${
              filter === tab
                ? 'bg-accent/15 text-accent'
                : 'bg-bg-card text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab} ({habits.filter((h) => h.status === tab).length})
          </button>
        ))}
      </div>

      {!loading && habits.length === 0 && (
        <div className="rounded-2xl border border-border bg-bg-card p-6">
          <p className="text-sm font-medium">No habits yet. Start with a template or create your own:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl}
                onClick={() => addTemplate(tpl)}
                className="rounded-lg border border-border bg-bg px-3 py-1.5 text-xs text-text-secondary transition hover:border-accent hover:text-accent"
              >
                + {tpl}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((habit) => {
          const done = todayLogs[habit.id]?.status === 'completed';
          return (
            <div
              key={habit.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-bg-card p-4 transition hover:border-accent/40 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleTodayCompletion(habit)}
                  className="shrink-0 transition hover:scale-105"
                  aria-label="Toggle completion"
                >
                  {done ? (
                    <CheckCircle2 className="h-6 w-6" style={{ color: habit.color }} />
                  ) : (
                    <Circle className="h-6 w-6 text-text-secondary" />
                  )}
                </button>
                <div>
                  <p className={`text-sm font-medium ${done ? 'text-text-secondary line-through' : ''}`}>
                    {habit.name}
                  </p>
                  <p className="text-xs text-text-secondary">
                    Target: {habit.target_value} {habit.target_unit || 'times'} · {habit.frequency} ·{' '}
                    <span className="capitalize">{habit.priority}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setEditingHabit(habit);
                    setModalOpen(true);
                  }}
                  title="Edit"
                  className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => duplicateHabit(habit)}
                  title="Duplicate"
                  className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                >
                  <Copy className="h-4 w-4" />
                </button>
                {habit.status === 'active' && (
                  <button
                    onClick={() => updateStatus(habit.id, 'paused')}
                    title="Pause"
                    className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-accent-sand"
                  >
                    <Pause className="h-4 w-4" />
                  </button>
                )}
                {habit.status === 'paused' && (
                  <button
                    onClick={() => updateStatus(habit.id, 'active')}
                    title="Resume"
                    className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-accent"
                  >
                    <Play className="h-4 w-4" />
                  </button>
                )}
                {habit.status !== 'archived' ? (
                  <button
                    onClick={() => updateStatus(habit.id, 'archived')}
                    title="Archive"
                    className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => updateStatus(habit.id, 'active')}
                    title="Restore"
                    className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-accent"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteHabit(habit)}
                  title="Delete permanently"
                  className="rounded-lg p-2 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <HabitModal
        open={modalOpen}
        editingHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}