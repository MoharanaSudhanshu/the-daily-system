import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  format,
  addDays,
  subDays,
  isSameDay,
  parseISO,
} from 'date-fns';
import {
  Plus,
  Check,
  Play,
  Pause,
  Flame,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  X,
  Pencil,
  Trash2,
  Sprout,
  Droplets,
  Dumbbell,
  Moon,
  Sparkles,
  BookOpen,
  Laptop,
  Heart,
  Footprints,
  Target,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

type HabitType = 'binary' | 'counter' | 'timer';
type FlowerType = 'daisy' | 'tulip' | 'lavender' | 'poppy' | 'cosmos' | 'bluebell';

interface HabitRow {
  id: string;
  name: string;
  habit_type?: string | null;
  color: string | null;
  target_value: number;
  target_unit: string | null;
  status: string;
  sort_order?: number | null;
}

interface HabitLogRow {
  id: string;
  habit_id: string;
  log_date: string;
  completed_value: number | null;
  status: string;
}

const PASTEL_THEMES: {
  id: string;
  label: string;
  color: string;
  bg: string;
  flower: FlowerType;
}[] = [
  { id: 'sky', label: 'Sky Water', color: '#7eaed3', bg: '#e8f1f8', flower: 'bluebell' },
  { id: 'peach', label: 'Peach Clay', color: '#d48b6c', bg: '#f7ebe4', flower: 'daisy' },
  { id: 'periwinkle', label: 'Periwinkle', color: '#8f93c9', bg: '#ececf7', flower: 'poppy' },
  { id: 'sage', label: 'Sage Mist', color: '#7aa68b', bg: '#e8f1eb', flower: 'lavender' },
  { id: 'rose', label: 'Blush Rose', color: '#d184a1', bg: '#f7e9ef', flower: 'tulip' },
  { id: 'sand', label: 'Warm Sand', color: '#c9a684', bg: '#f5efe8', flower: 'cosmos' },
];

function getHabitIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('water') || lower.includes('drink')) return Droplets;
  if (lower.includes('workout') || lower.includes('gym')) return Dumbbell;
  if (lower.includes('sleep') || lower.includes('rest')) return Moon;
  if (lower.includes('skin') || lower.includes('care')) return Sparkles;
  if (lower.includes('read') || lower.includes('book') || lower.includes('study')) return BookOpen;
  if (lower.includes('code') || lower.includes('leetcode') || lower.includes('work')) return Laptop;
  if (lower.includes('step') || lower.includes('walk') || lower.includes('run')) return Footprints;
  if (lower.includes('meditat') || lower.includes('health')) return Heart;
  return Target;
}

function getThemeForHabit(habit: HabitRow, index: number) {
  const match = PASTEL_THEMES.find(
    (t) => habit.color && t.color.toLowerCase() === habit.color.toLowerCase()
  );
  return match ?? PASTEL_THEMES[index % PASTEL_THEMES.length];
}

function inferHabitType(habit: HabitRow): HabitType {
  if (habit.habit_type === 'timer' || habit.target_unit === 'm' || habit.target_unit === 'min') {
    return 'timer';
  }
  if (habit.habit_type === 'counter' || (habit.target_value ?? 1) > 1) {
    return 'counter';
  }
  return 'binary';
}

function formatDuration(mins: number): string {
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function BotanicalFlower({
  type,
  color,
  done,
  progressRatio,
  size = 44,
}: {
  type: FlowerType;
  color: string;
  done: boolean;
  progressRatio: number;
  size?: number;
}) {
  const scale = done ? 1 : progressRatio > 0 ? 0.65 + progressRatio * 0.25 : 0.5;

  return (
    <svg
      width={size}
      height={size * 1.45}
      viewBox="0 0 40 58"
      className="pointer-events-none select-none overflow-visible transition-all duration-700 ease-out"
      style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center' }}
    >
      <path d="M20 56 Q19 40 20 22" stroke="#5d8366" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M20 48 Q12 44 10 40 Q15 41 20 45" fill="#6b9674" />
      <path d="M20 46 Q28 42 30 38 Q25 39 20 43" fill="#5d8366" />

      {done ? (
        <g>
          {type === 'daisy' && (
            <g transform="translate(20, 18)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <ellipse key={deg} cx="0" cy="-8" rx="3.2" ry="6.5" fill={color} transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="4.5" fill="#e5b963" />
            </g>
          )}
          {type === 'tulip' && (
            <path d="M12 22 C12 10 15 6 20 12 C25 6 28 10 28 22 C25 26 15 26 12 22 Z" fill={color} />
          )}
          {type === 'lavender' && (
            <g fill={color}>
              <ellipse cx="20" cy="10" rx="3.2" ry="4" />
              <ellipse cx="17" cy="15" rx="3" ry="3.5" />
              <ellipse cx="23" cy="15" rx="3" ry="3.5" />
              <ellipse cx="18" cy="21" rx="3.2" ry="3.5" />
              <ellipse cx="22" cy="21" rx="3.2" ry="3.5" />
            </g>
          )}
          {type === 'poppy' && (
            <g transform="translate(20, 18)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <circle key={deg} cx="0" cy="-6.5" r="6" fill={color} opacity="0.9" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="3.8" fill="#3a2f28" />
            </g>
          )}
          {type === 'cosmos' && (
            <g transform="translate(20, 18)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="0" cy="-7.5" rx="4" ry="6.5" fill={color} transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="4" fill="#f0c969" />
            </g>
          )}
          {type === 'bluebell' && (
            <g>
              <path d="M14 22 Q14 10 20 8 Q26 10 26 22 Q23 19 20 22 Q17 19 14 22 Z" fill={color} />
              <circle cx="20" cy="20" r="2" fill="#faf7f0" opacity="0.85" />
            </g>
          )}
        </g>
      ) : (
        <circle cx="20" cy="22" r="2.8" fill="#7aa68b" />
      )}
    </svg>
  );
}

function MiniVineFlower({ color, done }: { color: string; done: boolean }) {
  if (!done) {
    return (
      <span
        className="inline-block h-2 w-2 rounded-full transition-all duration-500"
        style={{ backgroundColor: color, opacity: 0.45 }}
      />
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" className="shrink-0 transition-transform duration-300 hover:scale-125">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle key={deg} cx="10" cy="5.5" r="3.2" fill={color} transform={`rotate(${deg} 10 10)`} />
      ))}
      <circle cx="10" cy="10" r="2.5" fill="#faf7f0" />
    </svg>
  );
}

export function HabitsPage() {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const [selectedDate, setSelectedDate] = useState(today);
  const dateKey = format(selectedDate, 'yyyy-MM-dd');
  const isToday = isSameDay(selectedDate, today);

  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [logs, setLogs] = useState<HabitLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [runningTimer, setRunningTimer] = useState<{ habitId: string; seconds: number } | null>(null);

  const [form, setForm] = useState({
    name: '',
    habitType: 'binary' as HabitType,
    target: 1,
    unit: 'times',
    colorHex: PASTEL_THEMES[0].color,
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    const lookbackStart = format(subDays(selectedDate, 90), 'yyyy-MM-dd');
    const lookbackEnd = format(selectedDate, 'yyyy-MM-dd');

    const [hRes, lRes] = await Promise.all([
      supabase
        .from('habits')
        .select('id, name, habit_type, color, target_value, target_unit, status, sort_order')
        .eq('status', 'active')
        .order('sort_order', { ascending: true }),
      supabase
        .from('habit_logs')
        .select('id, habit_id, log_date, completed_value, status')
        .gte('log_date', lookbackStart)
        .lte('log_date', lookbackEnd),
    ]);

    if (hRes.data) setHabits(hRes.data as HabitRow[]);
    if (lRes.data) setLogs(lRes.data as HabitLogRow[]);
    setLoading(false);
  }, [user, selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!runningTimer) return;
    const id = setInterval(() => {
      setRunningTimer((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => clearInterval(id);
  }, [runningTimer?.habitId]);

  const getLogForDate = (habitId: string) =>
    logs.find((l) => l.habit_id === habitId && l.log_date === dateKey);

  const getProgress = (habit: HabitRow): number => {
    const log = getLogForDate(habit.id);
    if (!log) return 0;
    if (log.status === 'completed') {
      return Math.max(habit.target_value || 1, log.completed_value ?? habit.target_value ?? 1);
    }
    return log.completed_value ?? 0;
  };

  const isDone = (habit: HabitRow): boolean => {
    const log = getLogForDate(habit.id);
    return log?.status === 'completed' || getProgress(habit) >= (habit.target_value || 1);
  };

  const doneCount = useMemo(
    () => habits.filter((h) => isDone(h)).length,
    [habits, logs, dateKey]
  );

  const getStreak = (habitId: string): number => {
    const completedDates = new Set(
      logs.filter((l) => l.habit_id === habitId && l.status === 'completed').map((l) => l.log_date)
    );
    let streak = 0;
    for (let i = 0; i < 90; i++) {
      const k = format(subDays(selectedDate, i), 'yyyy-MM-dd');
      if (completedDates.has(k)) {
        streak += 1;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  };

  const updateProgress = async (habit: HabitRow, nextValue: number) => {
    if (!user) return;
    const target = Math.max(1, habit.target_value || 1);
    const safeVal = Math.max(0, nextValue);
    const nextStatus = safeVal >= target ? 'completed' : 'incomplete';

    await supabase.from('habit_logs').upsert(
      {
        user_id: user.id,
        habit_id: habit.id,
        log_date: dateKey,
        completed_value: safeVal,
        target_snapshot: target,
        status: nextStatus,
      },
      { onConflict: 'habit_id,log_date' }
    );
    loadData();
  };

  const handleCardAction = (habit: HabitRow) => {
    const type = inferHabitType(habit);
    const target = Math.max(1, habit.target_value || 1);
    const current = getProgress(habit);

    if (type === 'binary') {
      updateProgress(habit, isDone(habit) ? 0 : target);
    } else if (type === 'counter') {
      updateProgress(habit, current >= target ? 0 : current + 1);
    } else {
      updateProgress(habit, current >= target ? 0 : Math.min(target, current + 15));
    }
  };

  const toggleTimer = (habit: HabitRow) => {
    if (runningTimer?.habitId === habit.id) {
      const addedMins = Math.max(1, Math.round(runningTimer.seconds / 60));
      updateProgress(habit, getProgress(habit) + addedMins);
      setRunningTimer(null);
    } else {
      setRunningTimer({ habitId: habit.id, seconds: 0 });
    }
  };

  const openNewModal = () => {
    setEditingId(null);
    const theme = PASTEL_THEMES[habits.length % PASTEL_THEMES.length];
    setForm({
      name: '',
      habitType: 'binary',
      target: 1,
      unit: 'times',
      colorHex: theme.color,
    });
    setModalOpen(true);
  };

  const openEditModal = (habit: HabitRow) => {
    setEditingId(habit.id);
    setForm({
      name: habit.name,
      habitType: inferHabitType(habit),
      target: habit.target_value || 1,
      unit: habit.target_unit || 'times',
      colorHex: habit.color || PASTEL_THEMES[0].color,
    });
    setModalOpen(true);
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.name.trim()) return;

    const targetValue = form.habitType === 'binary' ? 1 : Math.max(1, Number(form.target) || 1);
    const targetUnit =
      form.habitType === 'timer' ? 'm' : form.habitType === 'binary' ? 'times' : form.unit.trim() || 'times';

    if (editingId) {
      await supabase
        .from('habits')
        .update({
          name: form.name.trim(),
          habit_type: form.habitType,
          target_value: targetValue,
          target_unit: targetUnit,
          color: form.colorHex,
        })
        .eq('id', editingId);
    } else {
      await supabase.from('habits').insert({
        user_id: user.id,
        name: form.name.trim(),
        habit_type: form.habitType,
        target_value: targetValue,
        target_unit: targetUnit,
        start_date: dateKey,
        frequency: 'daily',
        selected_weekdays: [1, 2, 3, 4, 5, 6, 0],
        priority: 'medium',
        color: form.colorHex,
        status: 'active',
        sort_order: habits.length,
      });
    }

    setModalOpen(false);
    setEditingId(null);
    loadData();
  };

  const handleDeleteHabit = async (id: string) => {
    await supabase.from('habits').delete().eq('id', id);
    setModalOpen(false);
    loadData();
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pb-16">
      <div className="rounded-[32px] border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm sm:p-8">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] sm:text-4xl">
              Habits
            </h1>
            <p className="mt-0.5 text-xs font-medium text-[#7c7063]">
              {doneCount} of {habits.length} done
              {!isToday && (
                <span className="ml-2 rounded-full bg-[#efe5d8] px-2 py-0.5 text-[10px] font-semibold text-[#7c5c3e]">
                  Viewing {format(selectedDate, 'MMM d, yyyy')}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Botanical Vine Progress Bar */}
            {habits.length > 0 && (
              <div className="hidden items-center gap-1.5 rounded-full border border-[#ece5d9] bg-white/75 px-4 py-2 sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#7aa68b]/50" />
                {habits.map((h, idx) => {
                  const theme = getThemeForHabit(h, idx);
                  return (
                    <div key={h.id} className="flex items-center gap-1.5" title={h.name}>
                      <span className="h-px w-3 bg-[#c8d4c8]" />
                      <MiniVineFlower color={theme.color} done={isDone(h)} />
                    </div>
                  );
                })}
                <span className="h-px w-3 bg-[#c8d4c8]" />
              </div>
            )}

            {/* Time Travel Date Navigation */}
            <div className="inline-flex items-center gap-1 rounded-full border border-[#e6dfd3] bg-white px-1.5 py-1 shadow-sm">
              <button
                onClick={() => setSelectedDate((d) => subDays(d, 1))}
                className="rounded-full p-1 text-[#6b5d4d] transition hover:bg-[#f3eee4]"
                title="Previous day"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <label className="relative flex cursor-pointer items-center gap-1.5 px-2 text-xs font-medium text-[#2e241d]">
                <CalendarIcon className="h-3 w-3 text-[#7c5c3e]" />
                <span>{isToday ? 'Today' : format(selectedDate, 'd MMM')}</span>
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(parseISO(e.target.value));
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              <button
                onClick={() => setSelectedDate((d) => addDays(d, 1))}
                className="rounded-full p-1 text-[#6b5d4d] transition hover:bg-[#f3eee4]"
                title="Next day"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={openNewModal}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e2dad0] bg-white text-[#2e241d] shadow-sm transition hover:scale-105 hover:border-[#7c5c3e]"
              title="Plant a new habit"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4-Column Botanical Habits Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {!loading &&
            habits.map((habit, idx) => {
              const theme = getThemeForHabit(habit, idx);
              const type = inferHabitType(habit);
              const progress = getProgress(habit);
              const target = Math.max(1, habit.target_value || 1);
              const done = isDone(habit);
              const ratio = Math.min(1, Math.max(0, progress / target));
              const pct = ratio * 100;
              const streak = getStreak(habit.id);
              const IconComp = getHabitIcon(habit.name);
              const isTiming = runningTimer?.habitId === habit.id;

              const subtitle =
                type === 'binary'
                  ? done
                    ? 'Done'
                    : `${target} ${habit.target_unit || 'times'}`
                  : type === 'timer'
                    ? done
                      ? formatDuration(target)
                      : `${formatDuration(progress)} / ${formatDuration(target)}`
                    : `${progress} / ${target} ${habit.target_unit || 'times'}`;

              return (
                <div
                  key={habit.id}
                  onClick={() => handleCardAction(habit)}
                  style={{ backgroundColor: theme.bg }}
                  className="group relative flex min-h-[168px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#e8e0d5]/80 p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* Animated Liquid Wave Fill */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
                    style={{
                      height: `${done ? 58 : Math.max(14, pct)}%`,
                      backgroundColor: theme.color,
                      opacity: done ? 0.3 : 0.18,
                    }}
                  >
                    <svg
                      viewBox="0 0 120 12"
                      preserveAspectRatio="none"
                      className="absolute -top-[10px] left-0 h-[12px] w-full"
                    >
                      <path
                        d="M0 6 Q 15 0, 30 6 T 60 6 T 90 6 T 120 6 L 120 12 L 0 12 Z"
                        fill={theme.color}
                      />
                    </svg>
                  </div>

                  {/* Top Row */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        style={{
                          backgroundColor: done ? theme.color : 'rgba(255,255,255,0.75)',
                          borderColor: done ? theme.color : `${theme.color}80`,
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300"
                      >
                        {done ? (
                          <Check className="h-4 w-4 text-white" />
                        ) : (
                          <IconComp className="h-4 w-4 text-[#4a3e33]" />
                        )}
                      </span>

                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#5e5246] tabular-nums">
                        <Flame className="h-3 w-3 text-[#c78c56]" />
                        {streak}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(habit);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-[#6b5d4d] opacity-0 transition hover:bg-white hover:text-[#2e241d] group-hover:opacity-100"
                        title="Edit habit"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>

                      {type !== 'binary' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTimer(habit);
                          }}
                          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                            isTiming
                              ? 'bg-[#2e241d] text-white shadow-sm'
                              : 'bg-white/75 text-[#4a3e33] hover:bg-white'
                          }`}
                          title={isTiming ? 'Stop & log minutes' : 'Start focus timer'}
                        >
                          {isTiming ? <Pause className="h-3 w-3" /> : <Play className="ml-0.5 h-3 w-3" />}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row */}
                  <div className="relative z-10 mt-6 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#2e241d]">{habit.name}</h3>
                      <p className="mt-0.5 text-xs font-medium text-[#5e5246] tabular-nums">
                        {isTiming && runningTimer
                          ? `${Math.floor(runningTimer.seconds / 60)}:${String(runningTimer.seconds % 60).padStart(2, '0')} running`
                          : subtitle}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <BotanicalFlower
                        type={theme.flower}
                        color={theme.color}
                        done={done}
                        progressRatio={ratio}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

          {/* Plant another Slot Card */}
          <button
            type="button"
            onClick={openNewModal}
            className="flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-[22px] border border-dashed border-[#d8cfc2] bg-white/40 p-4 text-[#7c7063] transition hover:border-[#7c5c3e] hover:bg-white/70 hover:text-[#2e241d]"
          >
            <Sprout className="h-5 w-5" />
            <span className="text-xs font-medium">Plant another</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Habit Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveHabit}
            className="w-full max-w-md space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#2e241d]">
                {editingId ? 'Edit Habit' : 'Plant a new habit'}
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
              placeholder="Habit name (e.g., Drink water, LeetCode, Read)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#7c5c3e]"
            />

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#7c7063]">Tracking type</label>
              <select
                value={form.habitType}
                onChange={(e) => setForm({ ...form, habitType: e.target.value as HabitType })}
                className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs outline-none focus:border-[#7c5c3e]"
              >
                <option value="binary">Simple check-off</option>
                <option value="counter">Counter (glasses, pages)</option>
                <option value="timer">Duration / Timer (minutes)</option>
              </select>
            </div>

            {form.habitType !== 'binary' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#7c7063]">
                    Daily target {form.habitType === 'timer' ? '(minutes)' : ''}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.target}
                    onChange={(e) => setForm({ ...form, target: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs outline-none focus:border-[#7c5c3e]"
                  />
                </div>
                {form.habitType === 'counter' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#7c7063]">Unit</label>
                    <input
                      value={form.unit}
                      onChange={(e) => setForm({ ...form, unit: e.target.value })}
                      placeholder="glasses, pages, steps"
                      className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs outline-none focus:border-[#7c5c3e]"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-[#7c7063]">Card watercolor theme</label>
              <div className="flex flex-wrap gap-2">
                {PASTEL_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setForm({ ...form, colorHex: t.color })}
                    style={{ backgroundColor: t.color }}
                    title={t.label}
                    className={`h-7 w-7 rounded-full transition ${
                      form.colorHex === t.color ? 'scale-110 ring-2 ring-[#2e241d] ring-offset-2' : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingId ? (
                <button
                  type="button"
                  onClick={() => handleDeleteHabit(editingId)}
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
                className="rounded-full bg-[#7c5c3e] px-6 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32]"
              >
                {editingId ? 'Save Changes' : 'Plant Habit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}