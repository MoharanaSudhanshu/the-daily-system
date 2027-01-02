export type HabitType = 'binary' | 'numeric' | 'duration' | 'quantity' | 'reduction' | 'custom';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type HabitStatus = 'active' | 'paused' | 'archived';
export type HabitFrequency = 'daily' | 'weekdays' | 'weekly' | 'custom';
export type HabitLogStatus = 'completed' | 'partial' | 'incomplete' | 'skipped';

export interface Habit {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  habit_type: HabitType;
  target_value: number;
  target_unit: string | null;
  unit?: string | null;
  start_date: string;
  end_date: string | null;
  frequency: HabitFrequency;
  selected_weekdays: number[] | null;
  reminder_time: string | null;
  priority: Priority;
  status: HabitStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  user_id: string;
  habit_id: string;
  log_date: string;
  completed_value: number;
  target_snapshot: number;
  status: HabitLogStatus;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export type HabitUpsertPayload = Omit<Habit, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type HabitLogUpsertPayload = Omit<HabitLog, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isHabitScheduledOnDate(
  habit: Pick<Habit, 'status' | 'start_date' | 'end_date' | 'frequency' | 'selected_weekdays'>,
  date: Date,
  options?: { includePaused?: boolean }
): boolean {
  if (habit.status === 'archived') return false;
  if (habit.status === 'paused' && !options?.includePaused) return false;

  const iso = toLocalIsoDate(date);
  if (habit.start_date && iso < habit.start_date.slice(0, 10)) return false;
  if (habit.end_date && iso > habit.end_date.slice(0, 10)) return false;

  const day = date.getDay(); // 0 = Sun ... 6 = Sat
  const weekdays = Array.isArray(habit.selected_weekdays) ? habit.selected_weekdays : [];

  switch (habit.frequency) {
    case 'daily':
      return true;
    case 'weekdays':
      return day >= 1 && day <= 5;
    case 'weekly': {
      if (weekdays.length > 0) return weekdays.includes(day);
      const startIso = habit.start_date?.slice(0, 10);
      if (!startIso) return day === 0;
      const [y, m, d] = startIso.split('-').map(Number);
      const startDay = new Date(y, (m || 1) - 1, d || 1).getDay();
      return day === startDay;
    }
    case 'custom':
    default:
      return weekdays.includes(day);
  }
}

export function isHabitLogCompleted(log?: Pick<HabitLog, 'status' | 'completed_value' | 'target_snapshot'> | null): boolean {
  if (!log) return false;
  if (log.status === 'completed') return true;
  if (log.status === 'skipped' || log.status === 'incomplete') return false;
  const target = Math.max(1, log.target_snapshot || 1);
  return (log.completed_value ?? 0) >= target;
}

export function getHabitLogProgressPct(
  log: Pick<HabitLog, 'status' | 'completed_value' | 'target_snapshot'> | null | undefined,
  habitType: HabitType = 'binary'
): number {
  if (!log) return 0;
  if (log.status === 'completed') return 100;
  if (log.status === 'skipped' || log.status === 'incomplete') return 0;

  const target = Math.max(1, log.target_snapshot || 1);
  const value = Math.max(0, log.completed_value || 0);

  if (habitType === 'reduction') {
    return Math.min(100, Math.round(((target - value) / target) * 100));
  }
  return Math.min(100, Math.round((value / target) * 100));
}

export function normalizeHabitLogStatus(
  completedValue: number,
  targetSnapshot: number,
  requestedStatus?: HabitLogStatus
): HabitLogStatus {
  if (requestedStatus === 'skipped') return 'skipped';
  const target = Math.max(1, targetSnapshot || 1);
  const value = Math.max(0, completedValue || 0);

  if (requestedStatus === 'completed' || value >= target) return 'completed';
  if (value > 0) return 'partial';
  return 'incomplete';
}