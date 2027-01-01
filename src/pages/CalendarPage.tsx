import { useEffect, useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { CalendarEvent } from '@/types/calendar';
import { Priority } from '@/types/database';
import { exportEventsToIcs } from '@/lib/ics';

const COLORS = ['#A3B18A', '#588157', '#344E41', '#D4A373', '#DAD7CD', '#6B8F71'];

export function CalendarPage() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '10:00',
    color: '#A3B18A',
    priority: 'medium' as Priority,
  });

  const fetchEvents = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('calendar_events')
      .select('*')
      .order('start_at', { ascending: true });
    if (data) setEvents(data as CalendarEvent[]);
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
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q)
    );
  }, [events, search]);

  const openCreateModal = (date?: Date) => {
    const target = date || new Date();
    setEditing(null);
    setForm({
      title: '',
      description: '',
      date: format(target, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '10:00',
      color: '#A3B18A',
      priority: 'medium',
    });
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    const start = new Date(ev.start_at);
    const end = new Date(ev.end_at);
    setEditing(ev);
    setForm({
      title: ev.title,
      description: ev.description || '',
      date: format(start, 'yyyy-MM-dd'),
      startTime: format(start, 'HH:mm'),
      endTime: format(end, 'HH:mm'),
      color: ev.color,
      priority: ev.priority,
    });
    setModalOpen(true);
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;

    const startAt = new Date(`${form.date}T${form.startTime}:00`).toISOString();
    const endAt = new Date(`${form.date}T${form.endTime}:00`).toISOString();

    const payload = {
      user_id: user.id,
      title: form.title.trim(),
      description: form.description.trim() || null,
      start_at: startAt,
      end_at: endAt,
      color: form.color,
      priority: form.priority,
    };

    if (editing) {
      await supabase.from('calendar_events').update(payload).eq('id', editing.id);
    } else {
      await supabase.from('calendar_events').insert(payload);
    }
    setModalOpen(false);
    fetchEvents();
  };

  const deleteEvent = async (id: string) => {
    if (!confirm('Delete this event?')) return;
    await supabase.from('calendar_events').delete().eq('id', id);
    setModalOpen(false);
    fetchEvents();
  };

  const dayEvents = (day: Date) =>
    filteredEvents.filter((ev) => isSameDay(new Date(ev.start_at), day));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Calendar</h1>
          <p className="text-sm text-text-secondary">
            Schedule events, manage deadlines, and export to ICS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="rounded-xl border border-border bg-bg-card py-2 pl-8 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>
          <button
            onClick={() => exportEventsToIcs(filteredEvents)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <Download className="h-3.5 w-3.5" />
            Export ICS
          </button>
          <button
            onClick={() => openCreateModal(selectedDate || new Date())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent-forest px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            <Plus className="h-4 w-4" />
            New Event
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-bg-card p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{format(currentMonth, 'MMMM yyyy')}</h2>
          <div className="flex items-center gap-1 rounded-xl border border-border bg-bg p-1">
            <button
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              className="rounded-lg p-1.5 hover:bg-bg-elevated"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentMonth(new Date())}
              className="rounded-lg px-2.5 py-1 text-xs font-medium hover:bg-bg-elevated"
            >
              Today
            </button>
            <button
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className="rounded-lg p-1.5 hover:bg-bg-elevated"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium uppercase tracking-wider text-text-secondary">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="pb-2">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((day) => {
            const evs = dayEvents(day);
            const isToday = isSameDay(day, new Date());
            const inMonth = isSameMonth(day, currentMonth);

            return (
              <div
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`min-h-[84px] cursor-pointer rounded-xl border p-2 transition hover:border-accent/50 ${
                  selectedDate && isSameDay(day, selectedDate)
                    ? 'border-accent bg-accent/10'
                    : 'border-border bg-bg/60'
                } ${!inMonth ? 'opacity-40' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                      isToday ? 'bg-accent text-[#0B0F14]' : 'text-text-primary'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {evs.slice(0, 2).map((ev) => (
                    <button
                      key={ev.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(ev);
                      }}
                      className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium text-[#0B0F14]"
                      style={{ backgroundColor: ev.color }}
                    >
                      {ev.title}
                    </button>
                  ))}
                  {evs.length > 2 && (
                    <span className="block px-1 text-[10px] text-text-secondary">
                      +{evs.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editing ? 'Edit Event' : 'Create Event'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-text-secondary hover:bg-bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveEvent} className="space-y-3">
              <input
                required
                placeholder="Event title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <textarea
                rows={2}
                placeholder="Description (optional)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`h-6 w-6 rounded-full border-2 ${
                      form.color === c ? 'border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between pt-3">
                {editing ? (
                  <button
                    type="button"
                    onClick={() => deleteEvent(editing.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="rounded-xl bg-accent-forest px-5 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}