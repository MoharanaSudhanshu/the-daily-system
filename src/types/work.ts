import { Priority, toLocalIsoDate } from './database';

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

export interface TaskWithSubtasks extends Task {
  subtasks?: TaskSubtask[];
}

export type TaskUpsertPayload = Omit<Task, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type TaskPatch = Partial<Omit<Task, 'id' | 'user_id' | 'created_at'>>;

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

export interface GoalWithMilestones extends Goal {
  milestones?: GoalMilestone[];
}

export type GoalUpsertPayload = Omit<Goal, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type GoalPatch = Partial<Omit<Goal, 'id' | 'user_id' | 'created_at'>>;

const PRIORITY_RANK: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function getTaskSubtaskProgress(subtasks: readonly Pick<TaskSubtask, 'is_completed'>[]): {
  completed: number;
  total: number;
  pct: number;
} {
  const total = subtasks.length;
  const completed = subtasks.filter((s) => s.is_completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

export function isTaskOverdue(
  task: Pick<Task, 'is_completed' | 'due_date'>,
  referenceDate: Date = new Date()
): boolean {
  if (task.is_completed || !task.due_date) return false;
  return task.due_date.slice(0, 10) < toLocalIsoDate(referenceDate);
}

export function formatTaskDueLabel(task: Pick<Task, 'due_date' | 'due_time'>): string | null {
  if (!task.due_date) return null;
  const datePart = task.due_date.slice(0, 10);
  return task.due_time ? `${datePart} · ${task.due_time.slice(0, 5)}` : datePart;
}

export function compareTasksByPriorityAndOrder(
  a: Pick<Task, 'is_completed' | 'priority' | 'sort_order' | 'due_date'>,
  b: Pick<Task, 'is_completed' | 'priority' | 'sort_order' | 'due_date'>
): number {
  if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
  const pDiff = (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2);
  if (pDiff !== 0) return pDiff;
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
  if (a.due_date) return -1;
  if (b.due_date) return 1;
  return 0;
}

export function getGoalProgressPct(goal: Pick<Goal, 'current_value' | 'target_value' | 'status'>): number {
  if (goal.status === 'completed') return 100;
  const target = Number(goal.target_value) || 0;
  if (target <= 0) return 0;
  const current = Math.max(0, Number(goal.current_value) || 0);
  return Math.min(100, Math.round((current / target) * 100));
}

export function getGoalMilestoneProgress(
  milestones: readonly Pick<GoalMilestone, 'is_completed'>[]
): {
  completed: number;
  total: number;
  pct: number;
} {
  const total = milestones.length;
  const completed = milestones.filter((m) => m.is_completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

export function isGoalOverdue(
  goal: Pick<Goal, 'status' | 'deadline'>,
  referenceDate: Date = new Date()
): boolean {
  if (goal.status === 'completed' || goal.status === 'archived' || !goal.deadline) return false;
  return goal.deadline.slice(0, 10) < toLocalIsoDate(referenceDate);
}

export function deriveGoalStatus(
  currentValue: number,
  targetValue: number,
  currentStatus: GoalStatus
): GoalStatus {
  if (currentStatus === 'archived' || currentStatus === 'paused') return currentStatus;
  if (targetValue > 0 && currentValue >= targetValue) return 'completed';
  return 'active';
}