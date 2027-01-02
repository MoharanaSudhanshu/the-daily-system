import { useEffect, useMemo, useState } from 'react';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Pencil,
  X,
  Check,
  Calendar,
  Search,
  RotateCcw,
  Target,
  Trophy,
  Clock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Goal, GoalMilestone, GoalType } from '@/types/work';

const GOAL_TYPES: GoalType[] = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
  'long-term',
];

export function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState<Record<string, string>>({});
  const [customProgress, setCustomProgress] = useState<Record<string, string>>({});

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('active');
  const [typeFilter, setTypeFilter] = useState<'all' | GoalType>('all');
  const [search, setSearch] = useState('');

  // Create / Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    goal_type: 'yearly' as GoalType,
    target_value: 100,
    unit: 'items',
    deadline: '',
  });

  const fetchData = async () => {
    if (!user) return;
    const [gRes, mRes] = await Promise.all([
      supabase.from('goals').select('*').order('created_at', { ascending: false }),
      supabase.from('goal_milestones').select('*').order('sort_order', { ascending: true }),
    ]);
    if (gRes.data) setGoals(gRes.data as Goal[]);
    if (mRes.data) setMilestones(mRes.data as GoalMilestone[]);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      goal_type: 'yearly',
      target_value: 100,
      unit: 'items',
      deadline: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;

    const targetVal = Math.max(1, Number(form.target_value) || 1);

    if (editingId) {
      const existing = goals.find((g) => g.id === editingId);
      const currentVal = Number(existing?.current_value ?? 0);
      await supabase
        .from('goals')
        .update({
          title: form.title.trim(),
          goal_type: form.goal_type,
          target_value: targetVal,
          unit: form.unit.trim() || '%',
          deadline: form.deadline || null,
          status: currentVal >= targetVal ? 'completed' : 'active',
        })
        .eq('id', editingId);
    } else {
      await supabase.from('goals').insert({
        user_id: user.id,
        title: form.title.trim(),
        goal_type: form.goal_type,
        target_value: targetVal,
        current_value: 0,
        unit: form.unit.trim() || '%',
        deadline: form.deadline || null,
        status: 'active',
      });
    }

    resetForm();
    fetchData();
  };

  const startEdit = (g: Goal) => {
    setEditingId(g.id);
    setForm({
      title: g.title,
      goal_type: g.goal_type,
      target_value: Number(g.target_value),
      unit: g.unit || 'items',
      deadline: g.deadline || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateProgress = async (goal: Goal, nextVal: number) => {
    const clamped = Math.max(0, nextVal);
    await supabase
      .from('goals')
      .update({
        current_value: clamped,
        status: clamped >= Number(goal.target_value) ? 'completed' : 'active',
      })
      .eq('id', goal.id);
    fetchData();
  };

  const applyCustomProgress = async (goal: Goal) => {
    const raw = customProgress[goal.id];
    if (raw === undefined || raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    await updateProgress(goal, parsed);
    setCustomProgress((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const toggleGoalComplete = async (goal: Goal) => {
    const isDone = goal.status === 'completed';
    await updateProgress(goal, isDone ? 0 : Number(goal.target_value));
  };

  const addMilestone = async (goalId: string) => {
    const title = (newMilestone[goalId] || '').trim();
    if (!user || !title) return;
    await supabase.from('goal_milestones').insert({
      user_id: user.id,
      goal_id: goalId,
      title,
      sort_order: milestones.filter((m) => m.goal_id === goalId).length,
    });
    setNewMilestone({ ...newMilestone, [goalId]: '' });
    fetchData();
  };

  const toggleMilestone = async (m: GoalMilestone) => {
    await supabase
      .from('goal_milestones')
      .update({ is_completed: !m.is_completed })
      .eq('id', m.id);
    fetchData();
  };

  const deleteMilestone = async (id: string) => {
    await supabase.from('goal_milestones').delete().eq('id', id);
    fetchData();
  };

  const deleteGoal = async (id: string) => {
    if (!confirm('Delete this goal and its milestones?')) return;
    await supabase.from('goals').delete().eq('id', id);
    if (editingId === id) resetForm();
    fetchData();
  };

  // Stats
  const stats = useMemo(() => {
    const total = goals.length;
    const completed = goals.filter((g) => g.status === 'completed').length;
    const active = total - completed;
    const avgPct =
      total === 0
        ? 0
        : Math.round(
            goals.reduce(
              (acc, g) =>
                acc +
                Math.min(100, (Number(g.current_value) / Math.max(1, Number(g.target_value))) * 100),
              0
            ) / total
          );
    const dueSoon = goals.filter((g) => {
      if (g.status === 'completed' || !g.deadline) return false;
      const days = differenceInCalendarDays(parseISO(g.deadline), new Date());
      return days >= 0 && days <= 7;
    }).length;
    return { total, active, completed, avgPct, dueSoon };
  }, [goals]);

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((g) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' ? g.status === 'completed' : g.status !== 'completed');
      const matchesType = typeFilter === 'all' || g.goal_type === typeFilter;
      const matchesSearch = !q || g.title.toLowerCase().includes(q) || (g.unit || '').toLowerCase().includes(q);
      return matchesStatus && matchesType && matchesSearch;
    });
  }, [goals, statusFilter, typeFilter, search]);

  const renderDeadlineBadge = (deadline: string | null, isCompleted: boolean) => {
    if (!deadline) return null;
    const daysLeft = differenceInCalendarDays(parseISO(deadline), new Date());
    const formatted = format(parseISO(deadline), 'MMM d, yyyy');

    let colorClass = 'text-text-secondary bg-bg';
    let label = formatted;

    if (!isCompleted) {
      if (daysLeft < 0) {
        colorClass = 'text-red-400 bg-red-500/10';
        label = `${Math.abs(daysLeft)}d overdue`;
      } else if (daysLeft === 0) {
        colorClass = 'text-amber-500 bg-amber-500/10';
        label = 'Due today';
      } else if (daysLeft <= 7) {
        colorClass = 'text-amber-500 bg-amber-500/10';
        label = `${daysLeft}d left`;
      } else {
        label = `${formatted} (${daysLeft}d)`;
      }
    }

    return (
      <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium ${colorClass}`}>
        <Calendar className="h-3 w-3" />
        {label}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Goals</h1>
          <p className="text-sm text-text-secondary">
            Track long-term targets, deadlines, custom progress, and milestones.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search goals..."
            className="rounded-xl border border-border bg-bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Target className="h-3.5 w-3.5 text-accent" />
            Active Goals
          </div>
          <p className="mt-1 text-xl font-semibold">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-border bg-bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Trophy className="h-3.5 w-3.5 text-accent" />
            Completed
          </div>
          <p className="mt-1 text-xl font-semibold">{stats.completed}</p>
        </div>
        <div className="rounded-2xl border border-border bg-bg-card p-4">
          <div className="text-xs text-text-secondary">Avg. Progress</div>
          <p className="mt-1 text-xl font-semibold text-accent">{stats.avgPct}%</p>
        </div>
        <div className="rounded-2xl border border-border bg-bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            Due in 7 Days
          </div>
          <p className="mt-1 text-xl font-semibold">{stats.dueSoon}</p>
        </div>
      </div>

      {/* Create / Edit Goal Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-border bg-bg-card p-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text-secondary">
            {editingId ? 'Edit Goal' : 'Create New Goal'}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" />
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid gap-2 sm:grid-cols-6">
          <input
            required
            placeholder="Goal title (e.g., Solve 300 DSA problems)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-2"
          />
          <select
            value={form.goal_type}
            onChange={(e) => setForm({ ...form, goal_type: e.target.value as GoalType })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {GOAL_TYPES.map((t) => (
              <option key={t} value={t} className="capitalize">
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={form.target_value}
            onChange={(e) => setForm({ ...form, target_value: Number(e.target.value) })}
            placeholder="Target"
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <input
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            placeholder="Unit"
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            title="Optional deadline"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-forest px-5 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Save Changes' : 'Add Goal'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['active', 'completed', 'all'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-4 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === tab
                  ? 'bg-accent/15 text-accent'
                  : 'bg-bg-card text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | GoalType)}
          className="rounded-xl border border-border bg-bg-card px-3 py-1.5 text-xs text-text-secondary outline-none focus:border-accent"
        >
          <option value="all">All timeframes</option>
          {GOAL_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="rounded-2xl border border-border bg-bg-card p-8 text-center text-sm text-text-secondary">
          No matching goals found. Add one above or switch your filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredGoals.map((g) => {
            const isCompleted = g.status === 'completed';
            const pct = Math.min(
              100,
              Math.round((Number(g.current_value) / Math.max(1, Number(g.target_value))) * 100) || 0
            );
            const gMiles = milestones.filter((m) => m.goal_id === g.id);
            const doneMiles = gMiles.filter((m) => m.is_completed).length;

            return (
              <div
                key={g.id}
                className={`space-y-4 rounded-2xl border bg-bg-card p-5 transition ${
                  isCompleted ? 'border-accent/40 opacity-90' : 'border-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-accent">
                        {g.goal_type}
                      </span>
                      {renderDeadlineBadge(g.deadline, isCompleted)}
                    </div>
                    <h3
                      className={`text-base font-semibold ${
                        isCompleted ? 'text-text-secondary line-through' : ''
                      }`}
                    >
                      {g.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleGoalComplete(g)}
                      title={isCompleted ? 'Reset to 0' : 'Mark completed'}
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-accent/10 hover:text-accent"
                    >
                      {isCompleted ? (
                        <RotateCcw className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => startEdit(g)}
                      title="Edit goal"
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteGoal(g.id)}
                      title="Delete goal"
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-text-secondary">
                    <span>
                      {g.current_value} / {g.target_value} {g.unit}
                    </span>
                    <span className="font-medium text-accent">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-bg">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      {[-1, 1, 5, 10].map((delta) => (
                        <button
                          key={delta}
                          onClick={() => updateProgress(g, Number(g.current_value) + delta)}
                          className="rounded-lg border border-border bg-bg px-2 py-1 text-xs hover:border-accent"
                        >
                          {delta > 0 ? `+${delta}` : '−1'}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        placeholder="Set #"
                        value={customProgress[g.id] ?? ''}
                        onChange={(e) =>
                          setCustomProgress({ ...customProgress, [g.id]: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            applyCustomProgress(g);
                          }
                        }}
                        className="w-16 rounded-lg border border-border bg-bg px-2 py-1 text-xs outline-none focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => applyCustomProgress(g)}
                        className="rounded-lg bg-bg-elevated px-2 py-1 text-xs hover:text-accent"
                      >
                        Set
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-border pt-3">
                  <div className="flex items-center justify-between text-[11px] font-medium text-text-secondary">
                    <span>Milestones</span>
                    {gMiles.length > 0 && (
                      <span className="text-accent">
                        {doneMiles}/{gMiles.length} done
                      </span>
                    )}
                  </div>
                  {gMiles.map((m) => (
                    <div key={m.id} className="group flex items-center justify-between gap-2">
                      <button
                        onClick={() => toggleMilestone(m)}
                        className="flex flex-1 items-center gap-2 text-left text-xs"
                      >
                        {m.is_completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                        )}
                        <span className={m.is_completed ? 'text-text-secondary line-through' : ''}>
                          {m.title}
                        </span>
                      </button>
                      <button
                        onClick={() => deleteMilestone(m.id)}
                        title="Delete milestone"
                        className="rounded p-0.5 text-text-secondary opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      value={newMilestone[g.id] || ''}
                      onChange={(e) => setNewMilestone({ ...newMilestone, [g.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addMilestone(g.id);
                        }
                      }}
                      placeholder="Add milestone (Enter)..."
                      className="flex-1 rounded-lg border border-border bg-bg px-2.5 py-1 text-xs outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => addMilestone(g.id)}
                      className="rounded-lg bg-bg-elevated px-2.5 py-1 text-xs hover:text-accent"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}