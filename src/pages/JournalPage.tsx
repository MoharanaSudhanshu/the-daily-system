import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { PenLine, Plus, Search, Trash2, Pencil, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { DateNavigator } from '@/components/ui/DateNavigator';

interface JournalEntry {
  id: string;
  entry_date: string;
  title: string | null;
  went_well: string | null;
  could_improve: string | null;
  learned: string | null;
  grateful_for: string | null;
  tomorrow_priority: string | null;
  mood: string | null;
  productivity_rating: number | null;
  tags: string[];
  created_at: string;
}

const MOODS = ['Focused', 'Calm', 'Energized', 'Tired', 'Stressed', 'Grateful'];

export function JournalPage() {
  const { user } = useAuth();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    went_well: '',
    could_improve: '',
    learned: '',
    grateful_for: '',
    tomorrow_priority: '',
    mood: 'Focused',
    productivity_rating: 8,
    tagsInput: '',
  });

  const isToday = selectedDate === todayStr;

  const fetchEntries = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('journal_entries')
      .select('*')
      .order('entry_date', { ascending: false });
    if (data) setEntries(data as JournalEntry[]);
  };

  useEffect(() => {
    fetchEntries();
  }, [user]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      went_well: '',
      could_improve: '',
      learned: '',
      grateful_for: '',
      tomorrow_priority: '',
      mood: 'Focused',
      productivity_rating: 8,
      tagsInput: '',
    });
  };

  const saveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      user_id: user.id,
      entry_date: selectedDate,
      title: form.title.trim() || `Reflection — ${selectedDate}`,
      went_well: form.went_well.trim() || null,
      could_improve: form.could_improve.trim() || null,
      learned: form.learned.trim() || null,
      grateful_for: form.grateful_for.trim() || null,
      tomorrow_priority: form.tomorrow_priority.trim() || null,
      mood: form.mood,
      productivity_rating: Number(form.productivity_rating),
      tags,
    };

    if (editingId) {
      await supabase.from('journal_entries').update(payload).eq('id', editingId);
    } else {
      await supabase.from('journal_entries').insert(payload);
    }

    resetForm();
    fetchEntries();
  };

  const startEdit = (en: JournalEntry) => {
    setSelectedDate(en.entry_date);
    setEditingId(en.id);
    setForm({
      title: en.title || '',
      went_well: en.went_well || '',
      could_improve: en.could_improve || '',
      learned: en.learned || '',
      grateful_for: en.grateful_for || '',
      tomorrow_priority: en.tomorrow_priority || '',
      mood: en.mood || 'Focused',
      productivity_rating: en.productivity_rating ?? 8,
      tagsInput: en.tags?.join(', ') || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteEntry = async (id: string) => {
    if (!confirm('Delete this journal entry?')) return;
    await supabase.from('journal_entries').delete().eq('id', id);
    if (editingId === id) resetForm();
    fetchEntries();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((en) =>
      [en.title, en.went_well, en.could_improve, en.learned, en.grateful_for, en.mood]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q))
    );
  }, [entries, search]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Journal &amp; Mood</h1>
          <p className="text-sm text-text-secondary">
            Daily private reflection with structured prompts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries..."
              className="rounded-xl border border-border bg-bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>
        </div>
      </div>

      {(!isToday || editingId) && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          {editingId ? 'Editing journal entry for ' : 'Writing journal entry for '}
          <strong>{format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</strong>.
        </div>
      )}

      <form onSubmit={saveEntry} className="space-y-4 rounded-2xl border border-border bg-bg-card p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            placeholder="Entry title (optional)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent sm:col-span-2"
          />
          <select
            value={form.mood}
            onChange={(e) => setForm({ ...form, mood: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {MOODS.map((m) => (
              <option key={m} value={m}>
                Mood: {m}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {[
            { key: 'went_well', label: 'What went well today?' },
            { key: 'could_improve', label: 'What could I improve?' },
            { key: 'learned', label: 'What did I learn?' },
            { key: 'grateful_for', label: 'What am I grateful for?' },
          ].map((prompt) => (
            <div key={prompt.key}>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                {prompt.label}
              </label>
              <textarea
                rows={2}
                value={form[prompt.key as keyof typeof form] as string}
                onChange={(e) => setForm({ ...form, [prompt.key]: e.target.value })}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            placeholder="Priority for tomorrow..."
            value={form.tomorrow_priority}
            onChange={(e) => setForm({ ...form, tomorrow_priority: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <input
            placeholder="Tags (comma-separated)"
            value={form.tagsInput}
            onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
            className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg px-3 py-2 text-xs">
            <span className="text-text-secondary">Rating: {form.productivity_rating}/10</span>
            <input
              type="range"
              min="1"
              max="10"
              value={form.productivity_rating}
              onChange={(e) => setForm({ ...form, productivity_rating: Number(e.target.value) })}
              className="w-24 accent-[#A3B18A]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-bg px-4 py-2 text-sm text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent-forest px-5 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Update Entry' : 'Save Entry'}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {filtered.map((en) => (
          <div
            key={en.id}
            className={`space-y-2 rounded-2xl border p-5 transition ${
              en.entry_date === selectedDate
                ? 'border-accent/40 bg-accent/5'
                : 'border-border bg-bg-card'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <PenLine className="h-4 w-4 text-accent" />
                <div>
                  <h3 className="text-sm font-semibold">{en.title}</h3>
                  <p className="text-[11px] text-text-secondary">
                    {format(parseISO(en.entry_date), 'MMM d, yyyy')} · {en.mood} · Productivity{' '}
                    {en.productivity_rating}/10
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => startEdit(en)}
                  title="Edit entry"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-accent/10 hover:text-accent"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => deleteEntry(en.id)}
                  title="Delete entry"
                  className="rounded-lg p-1.5 text-text-secondary hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            {en.went_well && (
              <p className="text-xs text-text-secondary">
                <span className="font-medium text-text-primary">Went well:</span> {en.went_well}
              </p>
            )}
            {en.learned && (
              <p className="text-xs text-text-secondary">
                <span className="font-medium text-text-primary">Learned:</span> {en.learned}
              </p>
            )}
            {en.tomorrow_priority && (
              <p className="text-xs text-text-secondary">
                <span className="font-medium text-accent">Tomorrow:</span> {en.tomorrow_priority}
              </p>
            )}
            {en.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {en.tags.map((t) => (
                  <span key={t} className="rounded bg-bg px-2 py-0.5 text-[10px] text-text-secondary">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}