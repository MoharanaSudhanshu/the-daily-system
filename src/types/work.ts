import { Priority } from './database';

export interface Task {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  notes: string | null;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  is_completed: boolean;
  completed_at: string | null;
  recurrence_rule: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TaskSubtask {
  id: string;
  user_id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type GoalType = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'long-term';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';

export interface Goal {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  goal_type: GoalType;
  start_date: string;
  deadline: string | null;
  target_value: number;
  current_value: number;
  unit: string;
  priority: Priority;
  status: GoalStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalMilestone {
  id: string;
  user_id: string;
  goal_id: string;
  title: string;
  is_completed: boolean;
  due_date: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}