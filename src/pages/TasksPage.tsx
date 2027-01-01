import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Trash2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Priority } from '@/types/database';
import { Task, TaskSubtask } from '@/types/work';

type TaskView = 'today' | 'upcoming' | 'overdue' | 'completed' | 'all';

const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'bg-bg-elevated text-text-secondary',
  medium: 'bg-[#344E41]/30 text-[#A3B18A]',
  high: 'bg-[#D4A373]/20 text-[#D4A373]',
  critical: 'bg-red-500/20 text-red-400',
};

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [view, setView] = useState<TaskView>('all');
  const [search, setSearch] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const [form, setForm] = useState({
    title: '',
    due_date: format(new Date(), 'yyyy-MM-dd'),
    priority: 'medium' as Priority,
  });

  const today = format(new Date(), 'yyyy-MM-dd');

  const fetchData = async () => {
    if (!user) return;
    const [tRes, sRes] = await Promise.all([
      supabase.from('tasks').select('*').order('is_completed').order('due_date', { ascending: true }),
      supabase.from('task_subtasks').select('*').order('sort_order', { ascending: true }),
    ]);
    if (tRes.data) setTasks(tRes.data as Task[]);
    if (sRes.data) setSubtasks(sRes.data as TaskSubtask[]);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;
    await supabase.from('tasks').insert({
      user_id: user.id,
      title: form.title.trim(),
      due_date: form.due_date || null,
      priority: form.priority,
      sort_order: tasks.length,
    });
    setForm({ ...form, title: '' });
    fetchData();
  };

  const toggleTask = async (task: Task) => {
    const next = !task.is_completed;
    await supabase
      .from('tasks')
      .update({ is_completed: next, completed_at: next ? new Date().toISOString() : null })
      .eq('id', task.id);
    fetchData();
  };

  const deleteTask = async (id: string) => {
    if (!confirm('Delete this task and its subtasks?')) return;
    await supabase.from('tasks').delete().eq('id', id);
    fetchData();
  };

  const addSubtask = async (taskId: string) => {
    if (!user || !newSubtaskTitle.trim()) return;
    await supabase.from('task_subtasks').insert({
      user_id: user.id,
      task_id: taskId,
      title: newSubtaskTitle.trim(),
      sort_order: subtasks.filter((s) => s.task_id === taskId).length,
    });
    setNewSubtaskTitle('');
    fetchData();
  };

  const toggleSubtask = async (st: TaskSubtask) => {
    await supabase
      .from('task_subtasks')
      .update({ is_completed: !st.is_completed })
      .eq('id', st.id);
    fetchData();
  };

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q)) return false;
      if (view === 'completed') return t.is_completed;
      if (view === 'today') return !t.is_completed && t.due_date === today;
      if (view === 'upcoming') return !t.is_completed && !!t.due_date && t.due_date > today;
      if (view === 'overdue') return !t.is_completed && !!t.due_date && t.due_date < today;
      return true;
    });
  }, [tasks, search, view, today]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <p className="text-sm text-text-secondary">
          Organize priorities, deadlines, and subtasks.
        </p>
      </div>

      <form onSubmit={addTask} className="grid gap-2 rounded-2xl border border-border bg-bg-card p-4 sm:grid-cols-6">
        <input
          required
          placeholder="Add a new task..."
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-3"
        />
        <input
          type="date"
          value={form.due_date}
          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
          className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent-forest px-4 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'today', 'upcoming', 'overdue', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                view === tab
                  ? 'bg-accent/15 text-accent'
                  : 'bg-bg-card text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="rounded-xl border border-border bg-bg-card py-1.5 pl-8 pr-3 text-xs outline-none focus:border-accent"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {filteredTasks.map((task) => {
          const tSubs = subtasks.filter((s) => s.task_id === task.id);
          const isOpen = expandedTaskId === task.id;
          return (
            <div key={task.id} className="rounded-2xl border border-border bg-bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => toggleTask(task)} aria-label="Toggle task">
                    {task.is_completed ? (
                      <CheckCircle2 className="h-5 w-5 text-accent" />
                    ) : (
                      <Circle className="h-5 w-5 text-text-secondary" />
                    )}
                  </button>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        task.is_completed ? 'text-text-secondary line-through' : ''
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px]">
                      <span className={`rounded px-1.5 py-0.5 capitalize ${PRIORITY_STYLES[task.priority]}`}>
                        {task.priority}
                      </span>
                      {task.due_date && (
                        <span className="text-text-secondary">Due {task.due_date}</span>
                      )}
                      {tSubs.length > 0 && (
                        <span className="text-text-secondary">
                          {tSubs.filter((s) => s.is_completed).length}/{tSubs.length} subtasks
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setExpandedTaskId(isOpen ? null : task.id)}
                    className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated"
                    aria-label="Toggle subtasks"
                  >
                    {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="rounded-lg p-1.5 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 space-y-2 border-t border-border pt-3 pl-8">
                  {tSubs.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => toggleSubtask(st)}
                      className="flex w-full items-center gap-2 text-left text-xs"
                    >
                      {st.is_completed ? (
                        <CheckCircle2 className="h-4 w-4 text-accent" />
                      ) : (
                        <Circle className="h-4 w-4 text-text-secondary" />
                      )}
                      <span className={st.is_completed ? 'text-text-secondary line-through' : ''}>
                        {st.title}
                      </span>
                    </button>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Add subtask..."
                      className="flex-1 rounded-lg border border-border bg-bg px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => addSubtask(task.id)}
                      className="rounded-lg bg-accent-forest px-3 py-1.5 text-xs font-medium text-[#F5F5F5]"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filteredTasks.length === 0 && (
          <p className="rounded-2xl border border-border bg-bg-card p-6 text-center text-sm text-text-secondary">
            No tasks match this view.
          </p>
        )}
      </div>
    </div>
  );
}