import { useEffect, useMemo, useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Download,
  X,
  Trash2,
  MapPin,
  Repeat,
  Sparkles,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export type EventCategory =
  | 'personal'
  | 'festival'
  | 'holiday'
  | 'birthday'
  | 'study'
  | 'work';

interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  color: string;
  is_all_day: boolean;
  category: EventCategory;
  location: string | null;
  recurrence: string;
}

const CATEGORIES: { id: EventCategory; label: string; emoji: string; defaultColor: string }[] = [
  { id: 'personal', label: 'Personal', emoji: '📌', defaultColor: '#344e41' },
  { id: 'festival', label: 'Festival', emoji: '🪔', defaultColor: '#d97706' },
  { id: 'holiday', label: 'Holiday', emoji: '🎉', defaultColor: '#0284c7' },
  { id: 'birthday', label: 'Birthday', emoji: '🎂', defaultColor: '#db2777' },
  { id: 'study', label: 'Study', emoji: '📚', defaultColor: '#7c3aed' },
  { id: 'work', label: 'Work', emoji: '💼', defaultColor: '#059669' },
];

const COLORS = ['#a3b18a', '#3f704d', '#244134', '#d99b52', '#e6dfc8', '#5c8d73', '#d97706', '#0284c7', '#7c3aed'];

const SAMPLE_2027_FESTIVALS = [
  { title: "New Year's Day", event_date: '2027-01-01', category: 'holiday' as EventCategory, color: '#0284c7' },
  { title: 'Makar Sankranti', event_date: '2027-01-14', category: 'festival' as EventCategory, color: '#d97706' },
  { title: 'Republic Day', event_date: '2027-01-26', category: 'holiday' as EventCategory, color: '#0284c7' },
  { title: 'Holi', event_date: '2027-03-22', category: 'festival' as EventCategory, color: '#d97706' },
  { title: 'Utkal Dibasa', event_date: '2027-04-01', category: 'festival' as EventCategory, color: '#d97706' },
  { title: 'Rath Yatra', event_date: '2027-07-05', category: 'festival' as EventCategory, color: '#d97706' },
  { title: 'Independence Day', event_date: '2027-08-15', category: 'holiday' as EventCategory, color: '#0284c7' },
  { title: 'Diwali', event_date: '2027-10-29', category: 'festival' as EventCategory, color: '#d97706' },
];

export function CalendarPage() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | EventCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('personal');
  const [location, setLocation] = useState('');
  const [recurrence, setRecurrence] = useState('none');
  const [color, setColor] = useState(COLORS[1]);

  const fetchEvents = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true });
    if (!error && data) {
      setEvents(data as CalendarEvent[]);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [user]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesSearch =
        ev.title.toLowerCase().includes(search.toLowerCase()) ||
        (ev.description ?? '').toLowerCase().includes(search.toLowerCase());
      const matchesCat = activeCategory === 'all' || ev.category === activeCategory;
      return matchesSearch && matchesCat;
    });
  }, [events, search, activeCategory]);

  const openNewModal = (dateStr?: string) => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setEventDate(dateStr ?? format(new Date(), 'yyyy-MM-dd'));
    setIsAllDay(false);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('personal');
    setLocation('');
    setRecurrence('none');
    setColor(COLORS[1]);
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description ?? '');
    setEventDate(ev.event_date);
    setIsAllDay(Boolean(ev.is_all_day));
    setStartTime(ev.start_time ? ev.start_time.slice(0, 5) : '09:00');
    setEndTime(ev.end_time ? ev.end_time.slice(0, 5) : '10:00');
    setCategory(ev.category || 'personal');
    setLocation(ev.location ?? '');
    setRecurrence(ev.recurrence || 'none');
    setColor(ev.color || COLORS[1]);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setSaving(true);

    const payload = {
      user_id: user.id,
      title: title.trim(),
      description: description.trim() || null,
      event_date: eventDate,
      is_all_day: isAllDay,
      start_time: isAllDay ? null : startTime,
      end_time: isAllDay ? null : endTime,
      category,
      location: location.trim() || null,
      recurrence,
      color,
    };

    if (editingId) {
      await supabase.from('events').update(payload).eq('id', editingId);
    } else {
      await supabase.from('events').insert(payload);
    }

    setSaving(false);
    setModalOpen(false);
    fetchEvents();
  };

  const handleDelete = async () => {
    if (!editingId) return;
    await supabase.from('events').delete().eq('id', editingId);
    setModalOpen(false);
    fetchEvents();
  };

  const loadFestivals2027 = async () => {
    if (!user) return;
    const existingKeys = new Set(events.map((e) => `${e.title}|${e.event_date}`));
    const toInsert = SAMPLE_2027_FESTIVALS.filter(
      (f) => !existingKeys.has(`${f.title}|${f.event_date}`)
    ).map((f) => ({
      user_id: user.id,
      title: f.title,
      description: 'Added from 2027 Festival Preset',
      event_date: f.event_date,
      is_all_day: true,
      start_time: null,
      end_time: null,
      category: f.category,
      location: null,
      recurrence: 'yearly',
      color: f.color,
    }));

    if (toInsert.length > 0) {
      await supabase.from('events').insert(toInsert);
      fetchEvents();
    }
  };

  const exportICS = () => {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Daily System//EN'];
    events.forEach((ev) => {
      const dateCompact = ev.event_date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@thedailysystem`);
      lines.push(`SUMMARY:${ev.title}`);
      if (ev.is_all_day) {
        lines.push(`DTSTART;VALUE=DATE:${dateCompact}`);
      } else {
        const s = (ev.start_time ?? '09:00').replace(':', '') + '00';
        const e = (ev.end_time ?? '10:00').replace(':', '') + '00';
        lines.push(`DTSTART:${dateCompact}T${s}`);
        lines.push(`DTEND:${dateCompact}T${e}`);
      }
      if (ev.description) lines.push(`DESCRIPTION:${ev.description}`);
      if (ev.location) lines.push(`LOCATION:${ev.location}`);
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-daily-system.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getEmoji = (cat: EventCategory) =>
    CATEGORIES.find((c) => c.id === cat)?.emoji ?? '📌';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Calendar</h1>
          <p className="text-xs text-text-secondary">
            Schedule events, track festivals, all-day plans, and export to ICS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-border bg-bg-card py-2 pl-9 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>

          <button
            onClick={loadFestivals2027}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            2027 Festivals
          </button>

          <button
            onClick={exportICS}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium text-text-primary transition hover:border-accent/40"
          >
            <Download className="h-3.5 w-3.5" />
            Export ICS
          </button>

          <button
            onClick={() => openNewModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            New Event
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveCategory('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
            activeCategory === 'all'
              ? 'bg-accent text-white shadow-sm'
              : 'glass-surface text-text-secondary hover:text-text-primary'
          }`}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
              activeCategory === cat.id
                ? 'bg-accent text-white shadow-sm'
                : 'glass-surface text-text-secondary hover:text-text-primary'
            }`}
          >
            <span>{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="glass-surface rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
            <CalendarIcon className="h-4 w-4 text-accent" />
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="rounded-lg border border-border bg-bg-card p-1.5 hover:border-accent/40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="rounded-lg border border-border bg-bg-card px-3 py-1.5 text-xs font-medium hover:border-accent/40"
            >
              Today
            </button>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="rounded-lg border border-border bg-bg-card p-1.5 hover:border-accent/40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 pb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayEvents = filteredEvents.filter((ev) => ev.event_date === dateStr);
            const inMonth = isSameMonth(day, currentMonth);
            const today = isSameDay(day, new Date());

            return (
              <div
                key={dateStr}
                onClick={() => openNewModal(dateStr)}
                className={`min-h-[96px] cursor-pointer rounded-2xl border p-2 transition hover:border-accent/40 ${
                  today
                    ? 'border-accent bg-accent/10'
                    : inMonth
                      ? 'border-border bg-bg-card/60'
                      : 'border-transparent bg-bg-card/20 opacity-45'
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      today ? 'bg-accent text-white' : 'text-text-primary'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                </div>

                <div className="space-y-1">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(ev);
                      }}
                      style={{ backgroundColor: ev.color }}
                      className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium text-white shadow-sm transition hover:opacity-90"
                    >
                      {getEmoji(ev.category)} {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md space-y-4 rounded-3xl border border-white/60 bg-white/90 p-6 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#161d26]/95"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-text-primary">
                {editingId ? 'Edit Event' : 'Create Event'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-text-secondary hover:bg-black/5 hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="Event title (e.g., Diwali, Exam, Birthday)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-border bg-bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />

            {/* Category Selector */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setColor(cat.defaultColor);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    category === cat.id
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-bg-card text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  {cat.label}
                </button>
              ))}
            </div>

            <textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-border bg-bg-card px-3.5 py-2 text-sm outline-none focus:border-accent"
            />

            <div className="flex items-center gap-3">
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="flex-1 rounded-xl border border-border bg-bg-card px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium text-text-primary">
                <input
                  type="checkbox"
                  checked={isAllDay}
                  onChange={(e) => setIsAllDay(e.target.checked)}
                  className="accent-accent"
                />
                All Day
              </label>
            </div>

            {!isAllDay && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-xl border border-border bg-bg-card px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-xl border border-border bg-bg-card px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
                <input
                  type="text"
                  placeholder="Location (optional)"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-accent"
                />
              </div>
              <div className="relative">
                <Repeat className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-accent"
                >
                  <option value="none">Does not repeat</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            {/* Color Swatches */}
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-6 w-6 rounded-full transition ${
                    color === c ? 'scale-110 ring-2 ring-accent ring-offset-2' : ''
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingId ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}