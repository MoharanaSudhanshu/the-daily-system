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
  start_date: string;
  end_date: string | null;
  frequency: HabitFrequency;
  selected_weekdays: number[];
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
  created_at: string;
  updated_at: string;
}

export function isHabitScheduledOnDate(habit: Habit, date: Date): boolean {
  const iso = date.toISOString().slice(0, 10);
  if (iso < habit.start_date) return false;
  if (habit.end_date && iso > habit.end_date) return false;
  if (habit.status === 'archived') return false;
  const day = date.getDay(); // 0 = Sun ... 6 = Sat
  if (habit.frequency === 'daily') return true;
  if (habit.frequency === 'weekdays') return day >= 1 && day <= 5;
  return habit.selected_weekdays.includes(day);
}