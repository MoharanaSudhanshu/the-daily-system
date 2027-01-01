import { Priority } from './database';

export interface CalendarEvent {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
  color: string;
  priority: Priority;
  recurrence_rule: string | null;
  created_at: string;
  updated_at: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  active_weekdays: number[];
  status: 'active' | 'paused' | 'archived';
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface RoutineActivity {
  id: string;
  user_id: string;
  routine_id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  category: string | null;
  priority: Priority;
  sort_order: number;
  created_at: string;
  updated_at: string;
}