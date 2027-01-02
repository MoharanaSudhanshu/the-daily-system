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
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  parseISO,
  differenceInCalendarDays,
  getDay,
  getDate,
  getMonth,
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
  Clock,
  Copy,
  Pencil,
  CalendarDays,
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

type ViewMode = 'month' | 'week' | 'day' | 'plan';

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

const HOUR_START = 6; // 6 AM
const HOUR_END = 22; // 10 PM
const HOUR_HEIGHT = 60; // px per hour
const HOURS = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);

const CATEGORIES: { id: EventCategory; label: string; emoji: string; defaultColor: string }[] = [
  { id: 'personal', label: 'Personal', emoji: '📌', defaultColor: '#8a5d3b' },
  { id: 'work', label: 'Work', emoji: '💼', defaultColor: '#4f6d8a' },
  { id: 'study', label: 'Study', emoji: '📚', defaultColor: '#5c6b8a' },
  { id: 'festival', label: 'Festival', emoji: '🪔', defaultColor: '#8f4f63' },
  { id: 'holiday', label: 'Holiday', emoji: '🎉', defaultColor: '#4a7859' },
  { id: 'birthday', label: 'Birthday', emoji: '🎂', defaultColor: '#7d6a3e' },
];

// Earthy palette matching the screenshot
const COLORS = [
  '#8a5d3b', // Terracotta / Brown
  '#4f6d8a', // Slate Blue
  '#8f4f63', // Dusty Plum
  '#7d6a3e', // Warm Olive
  '#4a7859', // Sage Forest
  '#a66a58', // Clay
  '#5e548e', // Muted Indigo
  '#3b6a6c', // Deep Teal
];

const SAMPLE_2027_FESTIVALS = [
  { title: "New Year's Day", event_date: '2027-01-01', category: 'holiday' as EventCategory, color: '#4a7859' },
  { title: 'Makar Sankranti', event_date: '2027-01-14', category: 'festival' as EventCategory, color: '#8f4f63' },
  { title: 'Republic Day', event_date: '2027-01-26', category: 'holiday' as EventCategory, color: '#4a7859' },
  { title: 'Holi', event_date: '2027-03-22', category: 'festival' as EventCategory, color: '#8f4f63' },
  { title: 'Utkal Dibasa', event_date: '2027-04-01', category: 'festival' as EventCategory, color: '#8a5d3b' },
  { title: 'Rath Yatra', event_date: '2027-07-05', category: 'festival' as EventCategory, color: '#7d6a3e' },
  { title: 'Independence Day', event_date: '2027-08-15', category: 'holiday' as EventCategory, color: '#4a7859' },
  { title: 'Diwali', event_date: '2027-10-29', category: 'festival' as EventCategory, color: '#8f4f63' },
];

function occursOnDate(ev: CalendarEvent, targetDate: Date): boolean {
  const targetStr = format(targetDate, 'yyyy-MM-dd');
  if (ev.event_date === targetStr) return true;
  if (!ev.recurrence || ev.recurrence === 'none') return false;

  const baseDate = parseISO(ev.event_date);
  if (targetDate < baseDate) return false;

  if (ev.recurrence === 'weekly') return getDay(baseDate) === getDay(targetDate);
  if (ev.recurrence === 'monthly') return getDate(baseDate) === getDate(targetDate);
  if (ev.recurrence === 'yearly') {
    return getMonth(baseDate) === getMonth(targetDate) && getDate(baseDate) === getDate(targetDate);
  }
  return false;
}

function timeToMinutes(timeStr: string | null, fallback = 540): number {
  if (!timeStr) return fallback;
  const parts = timeStr.slice(0, 5).split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h * 60 + m;
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 am';
  if (hour === 12) return '12 pm';
  return hour > 12 ? `${hour - 12} pm` : `${hour} am`;
}

function formatTime12h(timeStr: string | null): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.slice(0, 5).split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour12 = h % 12 || 12;
  return mStr === '00' ? `${hour12} ${suffix}` : `${hour12}:${mStr} ${suffix}`;
}

export function CalendarPage() {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);

  // Default to 'week' to showcase the editorial time-grid layout right away
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | EventCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(
    () => new Date().getHours() * 60 + new Date().getMinutes()
  );

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(format(today, 'yyyy-MM-dd'));
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('personal');
  const [location, setLocation] = useState('');
  const [recurrence, setRecurrence] = useState('none');
  const [color, setColor] = useState(COLORS[0]);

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

  useEffect(() => {
    const timer = setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalOpen) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    const end = endOfWeek(currentDate, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        (ev.description ?? '').toLowerCase().includes(q) ||
        (ev.location ?? '').toLowerCase().includes(q);
      const matchesCat = activeCategory === 'all' || ev.category === activeCategory;
      return matchesSearch && matchesCat;
    });
  }, [events, search, activeCategory]);

  const getEventsForDay = (day: Date) => {
    return filteredEvents
      .filter((ev) => occursOnDate(ev, day))
      .sort((a, b) => {
        if (a.is_all_day !== b.is_all_day) return a.is_all_day ? -1 : 1;
        return (a.start_time ?? '').localeCompare(b.start_time ?? '');
      });
  };

  const selectedDayEvents = useMemo(
    () => getEventsForDay(selectedDate),
    [filteredEvents, selectedDate]
  );

  const upcomingEvents = useMemo(() => {
    return filteredEvents
      .filter((ev) => {
        const diff = differenceInCalendarDays(parseISO(ev.event_date), today);
        return diff >= 0 && diff <= 30;
      })
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
      .slice(0, 6);
  }, [filteredEvents, today]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: events.length };
    CATEGORIES.forEach((c) => {
      counts[c.id] = events.filter((e) => e.category === c.id).length;
    });
    return counts;
  }, [events]);

  const headerTitle = useMemo(() => {
    if (viewMode === 'week') {
      const s = weekDays[0];
      const e = weekDays[6];
      return `${format(s, 'd MMM')} – ${format(e, 'd MMM')}`;
    }
    if (viewMode === 'day') {
      return format(currentDate, 'EEEE, d MMM yyyy');
    }
    return format(currentDate, 'MMMM yyyy');
  }, [viewMode, weekDays, currentDate]);

  const navigatePrev = () => {
    if (viewMode === 'week') setCurrentDate((d) => subWeeks(d, 1));
    else if (viewMode === 'day') setCurrentDate((d) => subDays(d, 1));
    else setCurrentDate((d) => subMonths(d, 1));
  };

  const navigateNext = () => {
    if (viewMode === 'week') setCurrentDate((d) => addWeeks(d, 1));
    else if (viewMode === 'day') setCurrentDate((d) => addDays(d, 1));
    else setCurrentDate((d) => addMonths(d, 1));
  };

  const goToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  const openNewModal = (dateStr?: string, presetStart?: string) => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setEventDate(dateStr ?? format(selectedDate, 'yyyy-MM-dd'));
    setIsAllDay(false);
    const startH = presetStart ?? '09:00';
    const nextH = String(Math.min(23, Number(startH.slice(0, 2)) + 1)).padStart(2, '0');
    setStartTime(startH);
    setEndTime(`${nextH}:${startH.slice(3, 5) || '00'}`);
    setCategory('personal');
    setLocation('');
    setRecurrence('none');
    setColor(COLORS[0]);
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
    setColor(ev.color || COLORS[0]);
    setModalOpen(true);
  };

  const handleDuplicate = async (ev: CalendarEvent) => {
    if (!user) return;
    await supabase.from('events').insert({
      user_id: user.id,
      title: `${ev.title} (Copy)`,
      description: ev.description,
      event_date: ev.event_date,
      is_all_day: ev.is_all_day,
      start_time: ev.start_time,
      end_time: ev.end_time,
      category: ev.category,
      location: ev.location,
      recurrence: ev.recurrence,
      color: ev.color,
    });
    fetchEvents();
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
    setSelectedDate(parseISO(eventDate));
    fetchEvents();
  };

  const handleDeleteById = async (id: string) => {
    await supabase.from('events').delete().eq('id', id);
    if (editingId === id) setModalOpen(false);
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

  // Position of the live "now" indicator line inside the time grid
  const nowTopPx = ((nowMinutes - HOUR_START * 60) / 60) * HOUR_HEIGHT;
  const showNowLine = nowMinutes >= HOUR_START * 60 && nowMinutes <= HOUR_END * 60;

  return (
    <div className="mx-auto max-w-[1400px] space-y-4 pb-10">
      {/* Top Editorial Header Toolbar (matching screenshot) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] sm:text-4xl">
          {headerTitle}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date navigation */}
          <div className="inline-flex items-center gap-1 rounded-full border border-[#e6dfd3] bg-[#faf7f0] px-1 py-0.5 shadow-sm">
            <button
              onClick={navigatePrev}
              className="rounded-full p-1.5 text-[#6b5d4d] transition hover:bg-black/5 hover:text-[#2e241d]"
              aria-label="Previous"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={goToday}
              className="rounded-full px-3 py-1 text-xs font-semibold text-[#2e241d] transition hover:bg-black/5"
            >
              Today
            </button>
            <button
              onClick={navigateNext}
              className="rounded-full p-1.5 text-[#6b5d4d] transition hover:bg-black/5 hover:text-[#2e241d]"
              aria-label="Next"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* View Switcher Pill: Month | Week | Day | Plan */}
          <div className="inline-flex items-center rounded-full border border-[#e6dfd3] bg-[#f3eee4] p-1 shadow-sm">
            {(['month', 'week', 'day', 'plan'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium capitalize transition ${
                  viewMode === mode
                    ? 'bg-white text-[#2e241d] shadow-sm'
                    : 'text-[#6b5d4d] hover:text-[#2e241d]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Primary + Event Button */}
          <button
            onClick={() => openNewModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#7c5c3e] px-4 py-2 text-xs font-semibold text-[#faf7f0] shadow-sm transition hover:bg-[#6a4d32]"
          >
            <Plus className="h-3.5 w-3.5" />
            Event
          </button>
        </div>
      </div>

      {/* Secondary Controls Row: Search, Category Pills, Festivals, ICS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
              activeCategory === 'all'
                ? 'bg-[#2e241d] text-[#faf7f0]'
                : 'border border-[#e6dfd3] bg-[#faf7f0] text-[#6b5d4d] hover:text-[#2e241d]'
            }`}
          >
            All <span className="ml-0.5 opacity-70">{categoryCounts.all}</span>
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                activeCategory === cat.id
                  ? 'bg-[#2e241d] text-[#faf7f0]'
                  : 'border border-[#e6dfd3] bg-[#faf7f0] text-[#6b5d4d] hover:text-[#2e241d]'
              }`}
            >
              <span>{cat.emoji}</span>
              {cat.label}
              {categoryCounts[cat.id] > 0 && (
                <span className="ml-0.5 opacity-70">{categoryCounts[cat.id]}</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c9082]" />
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-40 rounded-full border border-[#e6dfd3] bg-[#faf7f0] py-1.5 pl-8 pr-3 text-xs text-[#2e241d] outline-none transition focus:w-52 focus:border-[#7c5c3e]"
            />
          </div>
          <button
            onClick={loadFestivals2027}
            className="inline-flex items-center gap-1 rounded-full border border-[#e2c69e] bg-[#fbf1e1] px-3 py-1.5 text-[11px] font-medium text-[#8a5d3b] transition hover:bg-[#f6e5c8]"
          >
            <Sparkles className="h-3 w-3" />
            2027 Festivals
          </button>
          <button
            onClick={exportICS}
            className="inline-flex items-center gap-1 rounded-full border border-[#e6dfd3] bg-[#faf7f0] px-3 py-1.5 text-[11px] font-medium text-[#4a3e33] transition hover:border-[#7c5c3e]/40"
          >
            <Download className="h-3 w-3" />
            ICS
          </button>
        </div>
      </div>

      {/* Main Layout: Calendar Surface + Side Inspector */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* Primary Calendar Surface */}
        <div className="min-w-0 overflow-hidden rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] shadow-sm">
          {/* ====== WEEK TIME-GRID VIEW (Exact Screenshot Layout) ====== */}
          {viewMode === 'week' && (
            <div className="overflow-x-auto">
              <div className="min-w-[820px]">
                {/* Column Day Headers */}
                <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))] border-b border-[#ece5d9] bg-[#faf7f0]">
                  <div className="p-2" />
                  {weekDays.map((day) => {
                    const isToday = isSameDay(day, today);
                    const isSelected = isSameDay(day, selectedDate);
                    const dayEvs = getEventsForDay(day);
                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setSelectedDate(day)}
                        className={`flex flex-col items-center border-l border-[#ece5d9] py-3 transition hover:bg-[#f3eee4]/60 ${
                          isSelected ? 'bg-[#f3eee4]/50' : ''
                        }`}
                      >
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7063]">
                          {format(day, 'EEE')}
                        </span>
                        <span
                          className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full font-serif text-lg tabular-nums ${
                            isToday
                              ? 'bg-[#7c5c3e] font-semibold text-[#faf7f0] shadow-sm'
                              : 'text-[#2e241d]'
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                        {/* Tiny activity dots under date matching screenshot */}
                        <div className="mt-1.5 flex h-1.5 items-center justify-center gap-0.5">
                          {dayEvs.slice(0, 5).map((ev) => (
                            <span
                              key={ev.id}
                              className="h-1 w-1 rounded-full"
                              style={{ backgroundColor: ev.color }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* All-Day Row */}
                <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))] border-b border-[#ece5d9] bg-[#f7f3eb]/60">
                  <div className="flex items-center justify-end pr-2.5 text-[10px] font-medium text-[#8c8173]">
                    all day
                  </div>
                  {weekDays.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const allDayEvents = getEventsForDay(day).filter((e) => e.is_all_day);
                    return (
                      <div
                        key={`ad-${dateStr}`}
                        onClick={() => {
                          setSelectedDate(day);
                          openNewModal(dateStr);
                        }}
                        className="min-h-[32px] cursor-pointer space-y-1 border-l border-[#ece5d9] p-1"
                      >
                        {allDayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(ev);
                            }}
                            style={{ backgroundColor: ev.color }}
                            className="truncate rounded-md px-2 py-0.5 text-[10px] font-medium text-white shadow-sm transition hover:opacity-90"
                          >
                            {ev.title}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>

                {/* Hourly Time Grid */}
                <div className="relative grid grid-cols-[60px_repeat(7,minmax(0,1fr))]">
                  {/* Time Labels Column */}
                  <div className="relative select-none bg-[#faf7f0]">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: `${HOUR_HEIGHT}px` }}
                        className="pr-2.5 pt-1 text-right text-[10px] font-medium text-[#8c8173] tabular-nums"
                      >
                        {formatHourLabel(hour)}
                      </div>
                    ))}
                  </div>

                  {/* 7 Day Columns */}
                  {weekDays.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const timedEvents = getEventsForDay(day).filter((e) => !e.is_all_day);
                    const isToday = isSameDay(day, today);

                    return (
                      <div
                        key={`col-${dateStr}`}
                        className="relative border-l border-[#ece5d9]"
                        style={{ height: `${HOURS.length * HOUR_HEIGHT}px` }}
                      >
                        {/* Clickable hour slots */}
                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            onClick={() =>
                              openNewModal(dateStr, `${String(hour).padStart(2, '0')}:00`)
                            }
                            style={{ height: `${HOUR_HEIGHT}px` }}
                            className="cursor-pointer border-b border-[#ece5d9]/80 transition hover:bg-[#f0e9dc]/50"
                          />
                        ))}

                        {/* Live Current-Time Line (Terracotta dot + line) */}
                        {isToday && showNowLine && (
                          <div
                            style={{ top: `${nowTopPx}px` }}
                            className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                          >
                            <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[#8a5d3b]" />
                            <div className="h-[2px] flex-1 bg-[#8a5d3b]" />
                          </div>
                        )}

                        {/* Positioned Timed Event Blocks */}
                        {timedEvents.map((ev) => {
                          const startMin = timeToMinutes(ev.start_time, 9 * 60);
                          const endMin = timeToMinutes(ev.end_time, startMin + 60);
                          const clampedStart = Math.max(HOUR_START * 60, startMin);
                          const durationMin = Math.max(30, endMin - clampedStart);
                          const topPx = ((clampedStart - HOUR_START * 60) / 60) * HOUR_HEIGHT;
                          const heightPx = Math.max(26, (durationMin / 60) * HOUR_HEIGHT - 2);

                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(day);
                                openEditModal(ev);
                              }}
                              style={{
                                top: `${topPx}px`,
                                height: `${heightPx}px`,
                                backgroundColor: ev.color,
                              }}
                              className="absolute inset-x-1 z-10 flex flex-col justify-start overflow-hidden rounded-lg px-2 py-1 text-left text-white shadow-sm transition hover:z-30 hover:brightness-105"
                            >
                              <span className="truncate text-[11px] font-semibold leading-tight">
                                {ev.title}
                              </span>
                              {heightPx >= 38 && (
                                <span className="truncate text-[10px] text-white/80 tabular-nums">
                                  {formatTime12h(ev.start_time)} – {formatTime12h(ev.end_time)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ====== DAY VIEW ====== */}
          {viewMode === 'day' && (
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#ece5d9] pb-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a5d3b]">
                    {isSameDay(currentDate, today) ? 'Today' : format(currentDate, 'EEEE')}
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-[#2e241d]">
                    {format(currentDate, 'd MMMM yyyy')}
                  </h2>
                </div>
                <button
                  onClick={() => openNewModal(format(currentDate, 'yyyy-MM-dd'))}
                  className="inline-flex items-center gap-1 rounded-full bg-[#7c5c3e] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Event
                </button>
              </div>
              <div className="relative grid grid-cols-[60px_1fr]">
                <div>
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="pr-3 pt-1 text-right text-[10px] font-medium text-[#8c8173] tabular-nums"
                    >
                      {formatHourLabel(hour)}
                    </div>
                  ))}
                </div>
                <div
                  className="relative border-l border-[#ece5d9]"
                  style={{ height: `${HOURS.length * HOUR_HEIGHT}px` }}
                >
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      onClick={() =>
                        openNewModal(
                          format(currentDate, 'yyyy-MM-dd'),
                          `${String(hour).padStart(2, '0')}:00`
                        )
                      }
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="cursor-pointer border-b border-[#ece5d9]/80 hover:bg-[#f0e9dc]/50"
                    />
                  ))}
                  {getEventsForDay(currentDate)
                    .filter((e) => !e.is_all_day)
                    .map((ev) => {
                      const startMin = timeToMinutes(ev.start_time, 9 * 60);
                      const endMin = timeToMinutes(ev.end_time, startMin + 60);
                      const topPx = ((Math.max(HOUR_START * 60, startMin) - HOUR_START * 60) / 60) * HOUR_HEIGHT;
                      const heightPx = Math.max(30, ((endMin - startMin) / 60) * HOUR_HEIGHT - 2);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(ev);
                          }}
                          style={{ top: `${topPx}px`, height: `${heightPx}px`, backgroundColor: ev.color }}
                          className="absolute inset-x-2 z-10 flex flex-col justify-start rounded-xl px-3 py-1.5 text-left text-white shadow-sm"
                        >
                          <span className="text-xs font-semibold">{getEmoji(ev.category)} {ev.title}</span>
                          <span className="text-[10px] text-white/80 tabular-nums">
                            {formatTime12h(ev.start_time)} – {formatTime12h(ev.end_time)}
                            {ev.location ? ` · ${ev.location}` : ''}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* ====== MONTH VIEW ====== */}
          {viewMode === 'month' && (
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-7 gap-2 pb-2 text-center text-[10px] font-semibold uppercase tracking-wider text-[#7c7063]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {monthDays.map((day) => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const dayEvents = getEventsForDay(day);
                  const inMonth = isSameMonth(day, currentDate);
                  const isToday = isSameDay(day, today);
                  const isSelected = isSameDay(day, selectedDate);
                  return (
                    <div
                      key={dateStr}
                      onClick={() => setSelectedDate(day)}
                      onDoubleClick={() => openNewModal(dateStr)}
                      className={`group min-h-[92px] cursor-pointer rounded-2xl border p-1.5 transition sm:min-h-[104px] sm:p-2 ${
                        isSelected
                          ? 'border-[#7c5c3e] bg-[#f3eee4]'
                          : isToday
                            ? 'border-[#7c5c3e]/50 bg-[#faf5ec]'
                            : inMonth
                              ? 'border-[#ece5d9] bg-white/70 hover:border-[#7c5c3e]/40'
                              : 'border-transparent bg-transparent opacity-40'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full font-serif text-xs tabular-nums ${
                            isToday ? 'bg-[#7c5c3e] font-semibold text-white' : 'text-[#2e241d]'
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openNewModal(dateStr);
                          }}
                          className="rounded p-0.5 text-[#7c7063] opacity-0 transition hover:text-[#7c5c3e] group-hover:opacity-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <div
                            key={`${ev.id}-${dateStr}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(ev);
                            }}
                            style={{ backgroundColor: ev.color }}
                            className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium text-white shadow-sm"
                          >
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 3 && (
                          <p className="px-1 text-[10px] font-semibold text-[#7c5c3e]">
                            +{dayEvents.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ====== PLAN / AGENDA VIEW ====== */}
          {viewMode === 'plan' && (
            <div className="space-y-2.5 p-4 sm:p-5">
              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dfd8cb] p-10 text-center text-xs text-[#7c7063]">
                  No events match your current filters.
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => openEditModal(ev)}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece5d9] bg-white px-4 py-3 transition hover:border-[#7c5c3e]/40"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: ev.color }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base text-white shadow-sm"
                      >
                        {getEmoji(ev.category)}
                      </div>
                      <div>
                        <p className="font-serif text-sm font-semibold text-[#2e241d]">{ev.title}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#7c7063]">
                          <span>{format(parseISO(ev.event_date), 'EEE, d MMM yyyy')}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {ev.is_all_day
                              ? 'All day'
                              : `${formatTime12h(ev.start_time)} – ${formatTime12h(ev.end_time)}`}
                          </span>
                          {ev.location && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="h-3 w-3" />
                                {ev.location}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#f3eee4] px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#5e564d]">
                      {ev.category}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Side Inspector: Selected Day + Upcoming */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2 border-b border-[#ece5d9] pb-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8a5d3b]">
                  {isSameDay(selectedDate, today) ? 'Today' : format(selectedDate, 'EEEE')}
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#2e241d]">
                  {format(selectedDate, 'd MMMM yyyy')}
                </h3>
              </div>
              <button
                onClick={() => openNewModal(format(selectedDate, 'yyyy-MM-dd'))}
                className="inline-flex items-center gap-1 rounded-full bg-[#7c5c3e] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#6a4d32]"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {selectedDayEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dfd8cb] p-6 text-center">
                  <CalendarDays className="mx-auto mb-1.5 h-5 w-5 text-[#9c9082]" />
                  <p className="text-xs text-[#7c7063]">No events scheduled.</p>
                </div>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="space-y-1.5 rounded-2xl border border-[#ece5d9] bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: ev.color }}
                        />
                        <div>
                          <p className="text-xs font-semibold text-[#2e241d]">
                            {getEmoji(ev.category)} {ev.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#7c7063] tabular-nums">
                            <Clock className="h-3 w-3" />
                            {ev.is_all_day
                              ? 'All day'
                              : `${formatTime12h(ev.start_time)} – ${formatTime12h(ev.end_time)}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button onClick={() => openEditModal(ev)} className="rounded p-1 text-[#8c8173] hover:text-[#2e241d]" title="Edit">
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button onClick={() => handleDuplicate(ev)} className="rounded p-1 text-[#8c8173] hover:text-[#2e241d]" title="Duplicate">
                          <Copy className="h-3 w-3" />
                        </button>
                        <button onClick={() => handleDeleteById(ev.id)} className="rounded p-1 text-[#8c8173] hover:text-red-500" title="Delete">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    {ev.description && (
                      <p className="pl-4 text-[11px] text-[#7c7063]">{ev.description}</p>
                    )}
                    <div className="flex flex-wrap gap-2 pl-4 text-[10px] text-[#8c8173]">
                      {ev.location && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-2.5 w-2.5" /> {ev.location}
                        </span>
                      )}
                      {ev.recurrence !== 'none' && (
                        <span className="inline-flex items-center gap-0.5 capitalize">
                          <Repeat className="h-2.5 w-2.5" /> {ev.recurrence}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm">
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#7c7063]">
              Upcoming (Next 30 Days)
            </h4>
            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-[#7c7063]">Nothing coming up soon.</p>
            ) : (
              <div className="space-y-2">
                {upcomingEvents.map((ev) => {
                  const daysAway = differenceInCalendarDays(parseISO(ev.event_date), today);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        const target = parseISO(ev.event_date);
                        setSelectedDate(target);
                        setCurrentDate(target);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#ece5d9] bg-white px-3 py-2 text-left transition hover:border-[#7c5c3e]/40"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: ev.color }} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#2e241d]">
                            {getEmoji(ev.category)} {ev.title}
                          </p>
                          <p className="text-[10px] text-[#7c7063]">
                            {format(parseISO(ev.event_date), 'd MMM')}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#f3eee4] px-2 py-0.5 text-[10px] font-semibold text-[#7c5c3e]">
                        {daysAway === 0 ? 'Today' : `${daysAway}d`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="w-full max-w-md space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#2e241d]">
                {editingId ? 'Edit Event' : 'Create Event'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#7c7063] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              required
              autoFocus
              placeholder="Event title (e.g., Deep work block, Diwali)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e]"
            />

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
                      ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white'
                      : 'border-[#dfd8cb] bg-white text-[#5e564d]'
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
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e]"
            />

            <div className="flex items-center gap-3">
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e]"
              />
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs font-medium text-[#2e241d]">
                <input
                  type="checkbox"
                  checked={isAllDay}
                  onChange={(e) => setIsAllDay(e.target.checked)}
                  className="accent-[#7c5c3e]"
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
                  className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e]"
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e]"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c9082]" />
                <input
                  type="text"
                  placeholder="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd8cb] bg-white py-2 pl-8 pr-3 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e]"
                />
              </div>
              <div className="relative">
                <Repeat className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c9082]" />
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd8cb] bg-white py-2 pl-8 pr-3 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e]"
                >
                  <option value="none">Does not repeat</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-6 w-6 rounded-full transition ${
                    color === c ? 'scale-110 ring-2 ring-[#7c5c3e] ring-offset-2' : ''
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingId ? (
                <button
                  type="button"
                  onClick={() => handleDeleteById(editingId)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10"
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
                className="rounded-full bg-[#7c5c3e] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:opacity-50"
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