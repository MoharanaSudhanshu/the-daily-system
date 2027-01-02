import { useEffect, useMemo, useState } from 'react';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';
import {
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Trash2,
  ChevronDown,
  ChevronRight,
  Edit3,
  Check,
  X,
  AlertCircle,
  Loader2,
  Calendar,
  ListTodo,
  Flame,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Priority } from '@/types/database';
import { Task, TaskSubtask } from '@/types/work';

type TaskView = 'today' | 'upcoming' | 'overdue' | 'completed' | 'all';
type SortMode = 'due_date' | 'priority';

const PRIORITY_STYLES: Record<Priority, { badge: string; dot: string; rank: number; label: string }> = {
  low: {
    badge: 'bg-[#ede8df] text-[#6d6256] dark:bg-white/10 dark:text-[#b5ab9e]',
    dot: '#9e9488',
    rank: 1,
    label: 'Low',
  },
  medium: {
    badge: 'bg-[#e8f1eb] text-[#3e6b4d] dark:bg-[#1a2b20] dark:text-[#9ccca9]',
    dot: '#588157',
    rank: 2,
    label: 'Medium',
  },
  high: {
    badge: 'bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]',
    dot: '#d48b6c',
    rank: 3,
    label: 'High',
  },
  critical: {
    badge: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    dot: '#dc2626',
    rank: 4,
    label: 'Critical',
  },
};

function formatDueLabel(dueDate: string | null | undefined, isCompleted: boolean): { text: string; isOverdue: boolean } {
  if (!dueDate) return { text: 'No due date', isOverdue: false };
  try {
    const d = parseISO(dueDate);
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    if (isToday(d)) return { text: 'Today', isOverdue: false };
    if (isTomorrow(d)) return { text: 'Tomorrow', isOverdue: false };
    const isOverdue = !isCompleted && dueDate < todayStr;
    return {
      text: isOverdue ? `Overdue · ${format(d, 'MMM d')}` : format(d, 'MMM d, yyyy'),
      isOverdue,
    };
  } catch {
    return { text: dueDate, isOverdue: false };
  }
}

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [view, setView] = useState<TaskView>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('due_date');
  const [search, setSearch] = useState('');

  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const [form, setForm] = useState({
    title: '',
    due_date: format(new Date(), 'yyyy-MM-dd'),
    priority: 'medium' as Priority,
  });

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    due_date: '',
    priority: 'medium' as Priority,
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const today = format(new Date(), 'yyyy-MM-dd');

  const fetchData = async () => {
    if (!user) return;
    const [tRes, sRes] = await Promise.all([
      supabase.from('tasks').select('*').order('is_completed').order('due_date', { ascending: true }),
      supabase.from('task_subtasks').select('*').order('sort_order', { ascending: true }),
    ]);
    if (tRes.error) setErrorMsg(tRes.error.message);
    if (sRes.error) setErrorMsg(sRes.error.message);
    if (tRes.data) setTasks(tRes.data as Task[]);
    if (sRes.data) setSubtasks(sRes.data as TaskSubtask[]);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    if (!user) return;
    setLoading(true);

    Promise.all([
      supabase.from('tasks').select('*').order('is_completed').order('due_date', { ascending: true }),
      supabase.from('task_subtasks').select('*').order('sort_order', { ascending: true }),
    ])
      .then(([tRes, sRes]) => {
        if (!active) return;
        if (tRes.error) setErrorMsg(tRes.error.message);
        if (sRes.error) setErrorMsg(sRes.error.message);
        if (tRes.data) setTasks(tRes.data as Task[]);
        if (sRes.data) setSubtasks(sRes.data as TaskSubtask[]);
      })
      .finally(() => {
        if (active) setLoading(false);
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

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;
    setBusy(true);
    setErrorMsg(null);

    const { error } = await supabase.from('tasks').insert({
      user_id: user.id,
      title: form.title.trim(),
      due_date: form.due_date || null,
      priority: form.priority,
      sort_order: tasks.length,
    });

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setForm((prev) => ({ ...prev, title: '' }));
    setStatusMsg('Task added.');
    fetchData();
  };

  const toggleTask = async (task: Task) => {
    const next = !task.is_completed;
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, is_completed: next, completed_at: next ? new Date().toISOString() : null }
          : t
      )
    );

    const { error } = await supabase
      .from('tasks')
      .update({ is_completed: next, completed_at: next ? new Date().toISOString() : null })
      .eq('id', task.id);

    if (error) {
      setErrorMsg(error.message);
      fetchData();
    }
  };

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setConfirmDeleteId(null);
    setEditForm({
      title: task.title,
      due_date: task.due_date ?? '',
      priority: task.priority,
    });
  };

  const saveEditTask = async (id: string) => {
    if (!editForm.title.trim()) {
      setErrorMsg('Task title cannot be empty.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase
      .from('tasks')
      .update({
        title: editForm.title.trim(),
        due_date: editForm.due_date || null,
        priority: editForm.priority,
      })
      .eq('id', id);

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setEditingTaskId(null);
    setStatusMsg('Task updated.');
    fetchData();
  };

  const deleteTask = async (id: string) => {
    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    setBusy(false);
    setConfirmDeleteId(null);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setTasks((prev) => prev.filter((t) => t.id !== id));
    setSubtasks((prev) => prev.filter((s) => s.task_id !== id));
    if (expandedTaskId === id) setExpandedTaskId(null);
    setStatusMsg('Task deleted.');
  };

  const addSubtask = async (taskId: string) => {
    if (!user || !newSubtaskTitle.trim()) return;
    setBusy(true);
    setErrorMsg(null);

    const { error } = await supabase.from('task_subtasks').insert({
      user_id: user.id,
      task_id: taskId,
      title: newSubtaskTitle.trim(),
      sort_order: subtasks.filter((s) => s.task_id === taskId).length,
    });

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setNewSubtaskTitle('');
    fetchData();
  };

  const toggleSubtask = async (st: TaskSubtask) => {
    const next = !st.is_completed;
    setSubtasks((prev) => prev.map((s) => (s.id === st.id ? { ...s, is_completed: next } : s)));
    const { error } = await supabase
      .from('task_subtasks')
      .update({ is_completed: next })
      .eq('id', st.id);

    if (error) {
      setErrorMsg(error.message);
      fetchData();
    }
  };

  const deleteSubtask = async (subId: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== subId));
    const { error } = await supabase.from('task_subtasks').delete().eq('id', subId);
    if (error) {
      setErrorMsg(error.message);
      fetchData();
    }
  };

  const counts = useMemo(() => {
    const dueToday = tasks.filter((t) => !t.is_completed && t.due_date === today).length;
    const overdue = tasks.filter((t) => !t.is_completed && !!t.due_date && t.due_date < today).length;
    const upcoming = tasks.filter((t) => !t.is_completed && !!t.due_date && t.due_date > today).length;
    const completed = tasks.filter((t) => t.is_completed).length;
    const completionRate = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

    return {
      all: tasks.length,
      today: dueToday,
      overdue,
      upcoming,
      completed,
      completionRate,
    };
  }, [tasks, today]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q)) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (view === 'completed') return t.is_completed;
      if (view === 'today') return !t.is_completed && t.due_date === today;
      if (view === 'upcoming') return !t.is_completed && !!t.due_date && t.due_date > today;
      if (view === 'overdue') return !t.is_completed && !!t.due_date && t.due_date < today;
      return true;
    });

    return list.sort((a, b) => {
      if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
      if (sortMode === 'priority') {
        const diff = PRIORITY_STYLES[b.priority].rank - PRIORITY_STYLES[a.priority].rank;
        if (diff !== 0) return diff;
      }
      const dateA = a.due_date || '9999-12-31';
      const dateB = b.due_date || '9999-12-31';
      return dateA.localeCompare(dateB);
    });
  }, [tasks, search, priorityFilter, view, sortMode, today]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
          Tasks
        </h1>
        <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
          Organize priorities, deadlines, and subtasks with calm focus.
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
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Due Today</p>
            <Calendar className="h-4 w-4 text-[#7c5c3e]" />
          </div>
          <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : counts.today}
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Overdue</p>
            <Flame className={`h-4 w-4 ${counts.overdue > 0 ? 'text-red-600' : 'text-[#9e9488]'}`} />
          </div>
          <p
            className={`mt-1.5 font-serif text-3xl font-semibold tabular-nums ${
              counts.overdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-[#2e241d] dark:text-[#f5f2eb]'
            }`}
          >
            {loading ? '—' : counts.overdue}
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Completed</p>
            <ListTodo className="h-4 w-4 text-[#588157]" />
          </div>
          <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : counts.completed}
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Completion Rate</p>
            <Sparkles className="h-4 w-4 text-[#d48b6c]" />
          </div>
          <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${counts.completionRate}%`}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#588157] transition-all duration-500"
              style={{ width: `${counts.completionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={addTask}
        className="grid gap-2.5 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18] sm:grid-cols-12"
      >
        <input
          required
          placeholder="Add a new task..."
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-5"
        />
        <input
          type="date"
          value={form.due_date}
          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2.5 text-xs tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-3"
        />
        <select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
          className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2.5 text-xs font-medium text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-2"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4a7859] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3d664a] disabled:opacity-50 sm:col-span-2"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add Task
        </button>
      </form>

      {/* Filter & Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'today', 'upcoming', 'overdue', 'completed'] as const).map((tab) => {
            const active = view === tab;
            const count = counts[tab];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setView(tab)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  active
                    ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                    : 'border-[#e6dfd3] bg-[#faf7f0] text-[#5e5246] hover:border-[#c9bcaa] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums leading-none ${
                    active
                      ? 'bg-white/20 text-white'
                      : tab === 'overdue' && count > 0
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        : 'bg-[#ede8df] text-[#6d6256] dark:bg-white/10 dark:text-[#b5ab9e]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
            aria-label="Filter by priority"
            className="rounded-full border border-[#e6dfd3] bg-[#faf7f0] px-3 py-1.5 text-xs font-medium text-[#5e5246] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]"
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Sort tasks"
            className="rounded-full border border-[#e6dfd3] bg-[#faf7f0] px-3 py-1.5 text-xs font-medium text-[#5e5246] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]"
          >
            <option value="due_date">Sort: Due date</option>
            <option value="priority">Sort: Priority</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9488]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-44 rounded-full border border-[#e6dfd3] bg-[#faf7f0] py-1.5 pl-8 pr-3 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
            />
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] py-14 text-sm text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading your tasks...
        </div>
      )}

      {/* Task List */}
      {!loading && (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const tSubs = subtasks.filter((s) => s.task_id === task.id);
            const subDoneCount = tSubs.filter((s) => s.is_completed).length;
            const subPct = tSubs.length > 0 ? Math.round((subDoneCount / tSubs.length) * 100) : 0;
            const isOpen = expandedTaskId === task.id;
            const isEditing = editingTaskId === task.id;
            const pStyle = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium;
            const dueMeta = formatDueLabel(task.due_date, task.is_completed);

            return (
              <div
                key={task.id}
                className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm transition hover:border-[#c9bcaa] dark:border-white/10 dark:bg-[#161c18]"
              >
                {isEditing ? (
                  <div className="grid gap-2.5 sm:grid-cols-12">
                    <input
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/15 dark:bg-[#0f1411] dark:text-[#f5f2eb] sm:col-span-5"
                    />
                    <input
                      type="date"
                      value={editForm.due_date}
                      onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })}
                      className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#0f1411] sm:col-span-3"
                    />
                    <select
                      value={editForm.priority}
                      onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}
                      className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-[#0f1411] sm:col-span-2"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => saveEditTask(task.id)}
                        disabled={busy}
                        className="flex-1 rounded-xl bg-[#4a7859] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTaskId(null)}
                        className="rounded-xl border border-[#dfd8cb] bg-white p-1.5 text-[#7c7063] dark:border-white/15 dark:bg-white/5"
                        aria-label="Cancel edit"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(task)}
                        aria-label="Toggle task"
                        className="mt-0.5 shrink-0 transition hover:scale-105"
                      >
                        {task.is_completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[#588157]" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#b5ab9e] hover:text-[#7c5c3e]" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`font-serif text-base font-medium leading-snug text-[#2e241d] dark:text-[#f5f2eb] ${
                            task.is_completed ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {task.title}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`rounded-full px-2 py-0.5 font-semibold ${pStyle.badge}`}>
                            {pStyle.label}
                          </span>
                          {task.due_date && (
                            <span
                              className={`tabular-nums ${
                                dueMeta.isOverdue
                                  ? 'font-semibold text-red-600 dark:text-red-400'
                                  : 'text-[#7c7063] dark:text-[#a69e92]'
                              }`}
                            >
                              {dueMeta.text}
                            </span>
                          )}
                          {tSubs.length > 0 && (
                            <span className="tabular-nums text-[#7c7063] dark:text-[#a69e92]">
                              · {subDoneCount}/{tSubs.length} subtasks
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedTaskId(isOpen ? null : task.id);
                          setNewSubtaskTitle('');
                        }}
                        className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-[#efe5d8] hover:text-[#2e241d] dark:hover:bg-white/10"
                        aria-label="Toggle subtasks"
                        title="Subtasks"
                      >
                        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>

                      {confirmDeleteId === task.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            disabled={busy}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-red-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#dfd8cb] bg-white px-2 py-1 text-[10px] text-[#7c7063] dark:border-white/15 dark:bg-white/5"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditTask(task)}
                            className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-[#efe5d8] hover:text-[#2e241d] dark:hover:bg-white/10"
                            aria-label="Edit task"
                            title="Edit task"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(task.id)}
                            className="rounded-lg p-1.5 text-[#7c7063] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                            aria-label="Delete task"
                            title="Delete task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Expanded Subtasks Panel */}
                {isOpen && (
                  <div className="mt-3.5 space-y-2.5 border-t border-[#ece5d9] pl-8 pt-3 dark:border-white/10">
                    {tSubs.length > 0 && (
                      <div className="mb-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#588157] transition-all duration-300"
                            style={{ width: `${subPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold tabular-nums text-[#7c7063] dark:text-[#a69e92]">
                          {subPct}%
                        </span>
                      </div>
                    )}

                    {tSubs.map((st) => (
                      <div key={st.id} className="group flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSubtask(st)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                        >
                          {st.is_completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#588157]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[#b5ab9e]" />
                          )}
                          <span
                            className={`truncate text-[#2e241d] dark:text-[#f5f2eb] ${
                              st.is_completed ? 'line-through opacity-55' : ''
                            }`}
                          >
                            {st.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSubtask(st.id)}
                          className="rounded p-1 text-[#9e9488] opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                          aria-label="Delete subtask"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addSubtask(task.id);
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="Add a subtask and press Enter..."
                        className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newSubtaskTitle.trim()}
                        className="rounded-xl bg-[#7c5c3e] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6a4d32] disabled:opacity-50"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-12 text-center text-sm text-[#7c7063] dark:border-white/15 dark:bg-[#161c18]">
              {search || priorityFilter !== 'all'
                ? 'No tasks match your current filters.'
                : 'No tasks in this view yet. Add one above to get started.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}