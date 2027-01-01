import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Goal, GoalMilestone, GoalType } from '@/types/work';

export function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState<Record<string, string>>({});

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

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;
    await supabase.from('goals').insert({
      user_id: user.id,
      title: form.title.trim(),
      goal_type: form.goal_type,
      target_value: Number(form.target_value) || 1,
      current_value: 0,
      unit: form.unit || '%',
      deadline: form.deadline || null,
    });
    setForm({ ...form, title: '' });
    fetchData();
  };

  const updateProgress = async (goal: Goal, nextVal: number) => {
    const clamped = Math.max(0, nextVal);
    await supabase
      .from('goals')
      .update({
        current_value: clamped,
        status: clamped >= goal.target_value ? 'completed' : 'active',
      })
      .eq('id', goal.id);
    fetchData();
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

  const deleteGoal = async (id: string) => {
    if (!confirm('Delete this goal and its milestones?')) return;
    await supabase.from('goals').delete().eq('id', id);
    fetchData();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Goals</h1>
        <p className="text-sm text-text-secondary">
          Track long-term targets, progress bars, and milestones.
        </p>
      </div>

      <form onSubmit={addGoal} className="grid gap-2 rounded-2xl border border-border bg-bg-card p-4 sm:grid-cols-6">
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
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
          <option value="long-term">Long-term</option>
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
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((Number(g.current_value) / Number(g.target_value)) * 100) || 0);
          const gMiles = milestones.filter((m) => m.goal_id === g.id);

          return (
            <div key={g.id} className="space-y-4 rounded-2xl border border-border bg-bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-accent">
                    {g.goal_type}
                  </span>
                  <h3 className="text-base font-semibold">{g.title}</h3>
                </div>
                <button
                  onClick={() => deleteGoal(g.id)}
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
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
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => updateProgress(g, Number(g.current_value) - 1)}
                    className="rounded-lg border border-border bg-bg px-2.5 py-1 text-xs hover:border-accent"
                  >
                    −1
                  </button>
                  <button
                    onClick={() => updateProgress(g, Number(g.current_value) + 1)}
                    className="rounded-lg border border-border bg-bg px-2.5 py-1 text-xs hover:border-accent"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => updateProgress(g, Number(g.current_value) + 5)}
                    className="rounded-lg border border-border bg-bg px-2.5 py-1 text-xs hover:border-accent"
                  >
                    +5
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-border pt-3">
                {gMiles.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => toggleMilestone(m)}
                    className="flex w-full items-center gap-2 text-left text-xs"
                  >
                    {m.is_completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-text-secondary" />
                    )}
                    <span className={m.is_completed ? 'text-text-secondary line-through' : ''}>
                      {m.title}
                    </span>
                  </button>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={newMilestone[g.id] || ''}
                    onChange={(e) => setNewMilestone({ ...newMilestone, [g.id]: e.target.value })}
                    placeholder="Add milestone..."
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
    </div>
  );
}