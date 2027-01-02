import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import {
  BookOpen,
  Plus,
  Trash2,
  Pencil,
  X,
  Timer,
  Target,
  CalendarPlus,
  Download,
  Search,
  Sparkles,
  Check,
  Clock,
  Layers,
  AlertCircle,
} from 'lucide-react';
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
  goal_id?: string | null;
}

interface GoalOption {
  id: string;
  title: string;
  current_value?: number | null;
  target_value?: number | null;
}

interface FocusSessionSummary {
  id: string;
  label: string | null;
  duration_minutes: number;
  completed_at: string;
}

const SUBJECT_PRESETS = [
  { subject: 'DSA', unit_label: 'problems', duration_minutes: 60 },
  { subject: 'AI / ML', unit_label: 'experiments', duration_minutes: 90 },
  { subject: 'Full-Stack', unit_label: 'modules', duration_minutes: 75 },
  { subject: 'System Design', unit_label: 'notes', duration_minutes: 45 },
];

export function StudyPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [goals, setGoals] = useState<GoalOption[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlySelectedDate, setOnlySelectedDate] = useState(false);
  const [syncToCalendar, setSyncToCalendar] = useState(false);

  const initialSubject = searchParams.get('subject')?.trim() || 'DSA';

  const [form, setForm] = useState({
    subject: initialSubject,
    duration_minutes: 60,
    units_completed: 2,
    unit_label: 'problems',
    notes: '',
    goal_id: '',
  });

  const isToday = selectedDate === todayStr;

  const fetchAllData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);

    const [logsRes, goalsRes, focusRes] = await Promise.all([
      supabase
        .from('study_logs')
        .select('*')
        .order('log_date', { ascending: false })
        .limit(120),
      supabase.from('goals').select('id,title,current_value,target_value').limit(40),
      supabase
        .from('focus_sessions')
        .select('id,label,duration_minutes,completed_at')
        .order('completed_at', { ascending: false })
        .limit(15),
    ]);

    if (logsRes.error) {
      setErrorMsg(logsRes.error.message);
    } else if (logsRes.data) {
      setLogs(logsRes.data as StudyLog[]);
    }

    if (!goalsRes.error && goalsRes.data) {
      setGoals(goalsRes.data as GoalOption[]);
    }

    if (!focusRes.error && focusRes.data) {
      setFocusSessions(focusRes.data as FocusSessionSummary[]);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const goalTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const g of goals) map[g.id] = g.title;
    return map;
  }, [goals]);

  const subjects = useMemo(() => {
    const set = new Set<string>(SUBJECT_PRESETS.map((p) => p.subject));
    for (const l of logs) set.add(l.subject);
    return Array.from(set);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (onlySelectedDate && l.log_date !== selectedDate) return false;
      if (subjectFilter !== 'all' && l.subject !== subjectFilter) return false;
      if (q) {
        const hay = `${l.subject} ${l.notes ?? ''} ${l.unit_label ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, onlySelectedDate, selectedDate, subjectFilter, searchQuery]);

  const totalMinutes = useMemo(
    () => logs.reduce((s, l) => s + (l.duration_minutes || 0), 0),
    [logs]
  );

  const totalUnits = useMemo(
    () => logs.reduce((s, l) => s + (l.units_completed || 0), 0),
    [logs]
  );

  const selectedDateMinutes = useMemo(
    () =>
      logs
        .filter((l) => l.log_date === selectedDate)
        .reduce((s, l) => s + (l.duration_minutes || 0), 0),
    [logs, selectedDate]
  );

  const matchingFocusMinutes = useMemo(() => {
    return focusSessions
      .filter((fs) => fs.completed_at?.slice(0, 10) === selectedDate)
      .reduce((s, fs) => s + (fs.duration_minutes || 0), 0);
  }, [focusSessions, selectedDate]);

  const resetForm = () => {
    setEditingId(null);
    setSyncToCalendar(false);
    setForm({
      subject: 'DSA',
      duration_minutes: 60,
      units_completed: 2,
      unit_label: 'problems',
      notes: '',
      goal_id: '',
    });
  };

  const applyPreset = (preset: (typeof SUBJECT_PRESETS)[number]) => {
    setForm((prev) => ({
      ...prev,
      subject: preset.subject,
      duration_minutes: preset.duration_minutes,
      unit_label: preset.unit_label,
    }));
  };

  const importFocusMinutes = () => {
    if (matchingFocusMinutes <= 0) return;
    setForm((prev) => ({
      ...prev,
      duration_minutes: matchingFocusMinutes,
      notes: prev.notes || `Imported from Focus Timer (${selectedDate})`,
    }));
    setStatusMsg(`Imported ${matchingFocusMinutes} focus min for ${selectedDate}.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.subject.trim()) return;

    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);

    const duration = Math.max(0, Number(form.duration_minutes) || 0);
    const units = Math.max(0, Number(form.units_completed) || 0);

    const payload = {
      user_id: user.id,
      log_date: selectedDate,
      subject: form.subject.trim(),
      duration_minutes: duration,
      units_completed: units,
      unit_label: form.unit_label.trim() || 'units',
      notes: form.notes.trim() || null,
      goal_id: form.goal_id || null,
    };

    const op = editingId
      ? supabase.from('study_logs').update(payload).eq('id', editingId)
      : supabase.from('study_logs').insert(payload);

    const { error } = await op;
    if (error) {
      setErrorMsg(error.message);
      setSaving(false);
      return;
    }

    // Optional cross-module sync: attach progress to linked goal
    if (!editingId && form.goal_id && units > 0) {
      const targetGoal = goals.find((g) => g.id === form.goal_id);
      if (targetGoal) {
        const nextVal = (targetGoal.current_value ?? 0) + units;
        await supabase.from('goals').update({ current_value: nextVal }).eq('id', targetGoal.id);
      }
    }

    // Optional cross-module sync: create matching calendar block
    if (!editingId && syncToCalendar && duration > 0) {
      const startDate = parseISO(`${selectedDate}T09:00:00`);
      const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
      await supabase.from('calendar_events').insert({
        user_id: user.id,
        title: `Study: ${payload.subject}`,
        description: payload.notes || `${duration} min · ${units} ${payload.unit_label}`,
        start_at: startDate.toISOString(),
        end_at: endDate.toISOString(),
      });
    }

    setSaving(false);
    setStatusMsg(editingId ? 'Study session updated.' : 'Study session logged.');
    resetForm();
    await fetchAllData();
  };

  const startEdit = (log: StudyLog) => {
    setSelectedDate(log.log_date);
    setEditingId(log.id);
    setConfirmDeleteId(null);
    setForm({
      subject: log.subject,
      duration_minutes: log.duration_minutes,
      units_completed: log.units_completed,
      unit_label: log.unit_label || 'units',
      notes: log.notes || '',
      goal_id: log.goal_id || '',
    });
  };

  const deleteLog = async (id: string) => {
    const { error } = await supabase.from('study_logs').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setConfirmDeleteId(null);
    if (editingId === id) resetForm();
    await fetchAllData();
  };

  const exportCsv = () => {
    const header = ['Date', 'Subject', 'Duration (min)', 'Units', 'Unit Label', 'Notes'];
    const lines = [
      header.join(','),
      ...filteredLogs.map((l) =>
        [
          l.log_date,
          l.subject,
          l.duration_minutes,
          l.units_completed,
          l.unit_label ?? 'units',
          l.notes ?? '',
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-logs-${selectedDate}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
            Study &amp; Coding Tracker
          </h1>
          <p className="mt-1 text-xs text-[#7c7063] dark:text-[#a69e92]">
            Track DSA, AI/ML, project work, and sync sessions with Focus, Goals, and Calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
          <Link
            to={`/focus?subject=${encodeURIComponent(form.subject)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-semibold text-[#7c5c3e] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#d8c3ab]"
          >
            <Timer className="h-3.5 w-3.5" />
            Focus Session
          </Link>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#2e241d] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
          >
            <Download className="h-3.5 w-3.5 text-[#7c5c3e] dark:text-[#d8c3ab]" />
            CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
            <Clock className="h-3.5 w-3.5 text-[#588157]" />
            Total Logged
          </div>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {(totalMinutes / 60).toFixed(1)}{' '}
            <span className="font-sans text-xs font-normal text-[#7c7063]">hrs</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
            <Sparkles className="h-3.5 w-3.5 text-[#7c5c3e]" />
            Selected Day
          </div>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {selectedDateMinutes}{' '}
            <span className="font-sans text-xs font-normal text-[#7c7063]">min</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
            <Layers className="h-3.5 w-3.5 text-[#588157]" />
            Units Completed
          </div>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            {totalUnits}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center gap-1.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
            <Timer className="h-3.5 w-3.5 text-[#b56d3b]" />
            Focus Bridge
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              {matchingFocusMinutes}m
            </span>
            {matchingFocusMinutes > 0 && (
              <button
                type="button"
                onClick={importFocusMinutes}
                className="rounded-full bg-[#588157]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#344e41] transition hover:bg-[#588157]/25 dark:bg-[#a3b18a]/15 dark:text-[#d6e2cf]"
              >
                Import
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Banners */}
      {!isToday && (
        <div className="rounded-2xl border border-[#d8c3ab] bg-[#efe5d8]/65 px-4 py-2.5 text-xs font-medium text-[#5e432b] dark:border-[#d8c3ab]/25 dark:bg-[#d8c3ab]/10 dark:text-[#e6d5c1]">
          {editingId ? 'Editing session on ' : 'Logging study session for '}
          <strong>{format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</strong>
          {' · '}
          {(selectedDateMinutes / 60).toFixed(1)} hrs logged on this day.
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-[#588157]/30 bg-[#588157]/10 px-4 py-2.5 text-xs text-[#344e41] dark:text-[#c9d6bf]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Check className="h-4 w-4" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SUBJECT_PRESETS.map((preset) => (
              <button
                key={preset.subject}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  form.subject === preset.subject
                    ? 'border-[#588157] bg-[#588157] text-[#faf7f0]'
                    : 'border-[#dfd8cb] bg-white text-[#5e5246] hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]'
                }`}
              >
                {preset.subject}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#7c7063] dark:text-[#a69e92]">
            {editingId ? 'Updating existing log' : `Target date: ${selectedDate}`}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-6">
          <input
            required
            placeholder="Subject (e.g., DSA, AI/ML)"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb] sm:col-span-2"
          />
          <input
            type="number"
            min="0"
            placeholder="Minutes"
            value={form.duration_minutes}
            onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
          />
          <input
            type="number"
            min="0"
            placeholder="Units"
            value={form.units_completed}
            onChange={(e) => setForm({ ...form, units_completed: Number(e.target.value) })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
          />
          <input
            placeholder="Label (problems)"
            value={form.unit_label}
            onChange={(e) => setForm({ ...form, unit_label: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
          />
          <div className="flex gap-1.5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#344e41] px-4 py-2 text-sm font-medium text-[#faf7f0] transition hover:bg-[#588157] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Update' : 'Log'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                title="Cancel edit"
                className="rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-2 text-[#7c7063] hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            placeholder="Session notes (key takeaways, problems solved, links...)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb] sm:col-span-2"
          />
          <select
            value={form.goal_id}
            onChange={(e) => setForm({ ...form, goal_id: e.target.value })}
            className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#111613] dark:text-[#f5f2eb]"
          >
            <option value="">Link to Goal (optional)</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>

        {!editingId && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#7c7063] dark:text-[#a69e92]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={syncToCalendar}
                onChange={(e) => setSyncToCalendar(e.target.checked)}
                className="accent-[#588157]"
              />
              <CalendarPlus className="h-3.5 w-3.5 text-[#7c5c3e]" />
              Also add study block to Calendar
            </label>
          </div>
        )}
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              subjectFilter === 'all'
                ? 'bg-[#2e241d] text-[#faf7f0] dark:bg-[#f5f2eb] dark:text-[#111613]'
                : 'border border-[#dfd8cb] bg-white text-[#5e5246] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]'
            }`}
          >
            All ({logs.length})
          </button>
          {subjects.slice(0, 6).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                subjectFilter === subj
                  ? 'bg-[#588157] text-[#faf7f0]'
                  : 'border border-[#dfd8cb] bg-white text-[#5e5246] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dfd8cb] bg-white px-3 py-1.5 text-xs text-[#5e5246] dark:border-white/10 dark:bg-[#161c18] dark:text-[#a69e92]">
            <input
              type="checkbox"
              checked={onlySelectedDate}
              onChange={(e) => setOnlySelectedDate(e.target.checked)}
              className="accent-[#588157]"
            />
            Selected day only
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9e9488]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search logs..."
              className="rounded-xl border border-[#dfd8cb] bg-white py-1.5 pl-8 pr-3 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
            />
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-6 text-center text-xs text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
            Loading study sessions...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-8 text-center text-xs text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
            No study sessions match the current filter.
          </div>
        ) : (
          filteredLogs.map((l) => {
            const linkedGoal = l.goal_id ? goalTitleMap[l.goal_id] : null;
            return (
              <div
                key={l.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                  l.log_date === selectedDate
                    ? 'border-[#588157]/50 bg-[#588157]/5 dark:border-[#a3b18a]/40'
                    : 'border-[#e6dfd3] bg-[#faf7f0] dark:border-white/10 dark:bg-[#161c18]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#588157]/15 text-[#344e41] dark:bg-[#a3b18a]/15 dark:text-[#c9d6bf]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-base font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                        {l.subject}
                      </p>
                      {linkedGoal && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#efe5d8] px-2 py-0.5 text-[10px] font-medium text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
                          <Target className="h-2.5 w-2.5" />
                          {linkedGoal}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#7c7063] dark:text-[#a69e92]">
                      {format(parseISO(l.log_date), 'MMM d, yyyy')} · {l.duration_minutes} min ·{' '}
                      {l.units_completed} {l.unit_label || 'units'}
                    </p>
                    {l.notes && (
                      <p className="mt-1 text-xs text-[#5e5246] dark:text-[#c9c2b8]">{l.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(l)}
                    title="Edit session"
                    className="rounded-lg p-2 text-[#7c7063] transition hover:bg-[#588157]/10 hover:text-[#344e41] dark:text-[#a69e92]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  {confirmDeleteId === l.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => deleteLog(l.id)}
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-[#dfd8cb] px-2 py-1 text-[11px] text-[#7c7063]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(l.id)}
                      title="Delete session"
                      className="rounded-lg p-2 text-[#7c7063] transition hover:bg-red-500/10 hover:text-red-500 dark:text-[#a69e92]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}