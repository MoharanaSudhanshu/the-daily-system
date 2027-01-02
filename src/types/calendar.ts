import { Priority, toLocalIsoDate } from './database';

export type RoutineStatus = 'active' | 'paused' | 'archived';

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

export type CalendarEventUpsertPayload = Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type CalendarEventPatch = Partial<Omit<CalendarEvent, 'id' | 'user_id' | 'created_at'>>;

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  active_weekdays: number[] | null;
  status: RoutineStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type RoutineUpsertPayload = Omit<Routine, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type RoutinePatch = Partial<Omit<Routine, 'id' | 'user_id' | 'created_at'>>;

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

export type RoutineActivityUpsertPayload = Omit<RoutineActivity, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export type RoutineActivityPatch = Partial<
  Omit<RoutineActivity, 'id' | 'routine_id' | 'user_id' | 'created_at'>
>;

export interface RoutineWithActivities extends Routine {
  activities?: RoutineActivity[];
}

function parseTimestampMs(value: string): number | null {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function getCalendarEventDurationMinutes(
  event: Pick<CalendarEvent, 'start_at' | 'end_at' | 'all_day'>
): number {
  if (event.all_day) return 24 * 60;
  const startMs = parseTimestampMs(event.start_at);
  const endMs = parseTimestampMs(event.end_at);
  if (startMs === null || endMs === null) return 0;
  return Math.max(0, Math.round((endMs - startMs) / 60_000));
}

export function isCalendarEventOnDate(
  event: Pick<CalendarEvent, 'start_at' | 'end_at' | 'all_day'>,
  date: Date
): boolean {
  const targetIso = toLocalIsoDate(date);
  const startDate = new Date(event.start_at);
  const endDate = new Date(event.end_at);
  if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())) {
    return false;
  }

  const startIso = toLocalIsoDate(startDate);
  const endIso = toLocalIsoDate(endDate);
  if (event.all_day) {
    return targetIso >= startIso && targetIso <= endIso;
  }

  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).getTime();
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).getTime();
  return startDate.getTime() <= dayEnd && endDate.getTime() >= dayStart;
}

export function doCalendarEventsOverlap(
  a: Pick<CalendarEvent, 'start_at' | 'end_at' | 'all_day'>,
  b: Pick<CalendarEvent, 'start_at' | 'end_at' | 'all_day'>
): boolean {
  if (a.all_day || b.all_day) {
    return (
      toLocalIsoDate(new Date(a.start_at)) <= toLocalIsoDate(new Date(b.end_at)) &&
      toLocalIsoDate(new Date(b.start_at)) <= toLocalIsoDate(new Date(a.end_at))
    );
  }
  const aStart = parseTimestampMs(a.start_at);
  const aEnd = parseTimestampMs(a.end_at);
  const bStart = parseTimestampMs(b.start_at);
  const bEnd = parseTimestampMs(b.end_at);
  if (aStart === null || aEnd === null || bStart === null || bEnd === null) return false;
  return aStart < bEnd && bStart < aEnd;
}

export function compareCalendarEventsByStart(
  a: Pick<CalendarEvent, 'all_day' | 'start_at' | 'end_at'>,
  b: Pick<CalendarEvent, 'all_day' | 'start_at' | 'end_at'>
): number {
  if (a.all_day !== b.all_day) return a.all_day ? -1 : 1;
  const aMs = parseTimestampMs(a.start_at) ?? 0;
  const bMs = parseTimestampMs(b.start_at) ?? 0;
  if (aMs !== bMs) return aMs - bMs;
  const aEnd = parseTimestampMs(a.end_at) ?? 0;
  const bEnd = parseTimestampMs(b.end_at) ?? 0;
  return aEnd - bEnd;
}

export function isRoutineActiveOnDate(
  routine: Pick<Routine, 'status' | 'active_weekdays'>,
  date: Date
): boolean {
  if (routine.status !== 'active') return false;
  const weekdays = Array.isArray(routine.active_weekdays) ? routine.active_weekdays : [];
  if (weekdays.length === 0) return true;
  return weekdays.includes(date.getDay());
}

function parseTimeToMinutes(timeStr: string): number | null {
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 24 || minutes < 0 || minutes >= 60) return null;
  return hours * 60 + minutes;
}

export function getRoutineActivityDurationMinutes(
  activity: Pick<RoutineActivity, 'start_time' | 'end_time'>
): number {
  const start = parseTimeToMinutes(activity.start_time);
  const end = parseTimeToMinutes(activity.end_time);
  if (start === null || end === null) return 0;
  if (end >= start) return end - start;
  return 24 * 60 - start + end;
}