import { supabase } from './supabase';

export const BACKUP_TABLES = [
  'categories',
  'habits',
  'habit_logs',
  'goals',
  'goal_milestones',
  'tasks',
  'task_subtasks',
  'calendar_events',
  'routines',
  'routine_activities',
  'water_logs',
  'fitness_logs',
  'sleep_logs',
  'study_logs',
  'journal_entries',
  'focus_sessions',
  'user_settings',
] as const;

export interface BackupPayload {
  schema_version: string;
  exported_at: string;
  app: 'THE_DAILY_SYSTEM';
  data: Record<string, Record<string, unknown>[]>;
}

export async function exportFullBackup(): Promise<BackupPayload> {
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const table of BACKUP_TABLES) {
    const { data: rows, error } = await supabase.from(table).select('*');
    if (error) throw new Error(`Failed to export ${table}: ${error.message}`);
    data[table] = (rows || []) as Record<string, unknown>[];
  }

  return {
    schema_version: '1.0.0',
    exported_at: new Date().toISOString(),
    app: 'THE_DAILY_SYSTEM',
    data,
  };
}

export function downloadJson(payload: BackupPayload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `the-daily-system-backup-${dateTag}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateBackupJson(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid JSON structure.');
  const candidate = raw as Partial<BackupPayload>;
  if (candidate.app !== 'THE_DAILY_SYSTEM' || !candidate.data || typeof candidate.data !== 'object') {
    throw new Error('This file is not a valid The Daily System backup.');
  }
  return candidate as BackupPayload;
}

export async function restoreBackupSafe(payload: BackupPayload, currentUserId: string) {
  let restoredCount = 0;
  for (const table of BACKUP_TABLES) {
    const rows = payload.data[table];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    // Force ownership to the authenticated owner account to satisfy RLS
    const sanitized = rows.map((row) => ({ ...row, user_id: currentUserId }));
    const conflictKey = table === 'user_settings' ? 'user_id' : 'id';

    const { error } = await supabase.from(table).upsert(sanitized, { onConflict: conflictKey });
    if (error) throw new Error(`Restore failed on ${table}: ${error.message}`);
    restoredCount += sanitized.length;
  }
  return restoredCount;
}

export async function exportHabitLogsCsv() {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('log_date,habit_id,completed_value,target_snapshot,status,notes')
    .order('log_date', { ascending: false });
  if (error) throw new Error(error.message);

  const header = ['log_date', 'habit_id', 'completed_value', 'target_snapshot', 'status', 'notes'];
  const lines = [header.join(',')];
  (data || []).forEach((row) => {
    const r = row as Record<string, unknown>;
    lines.push(
      header
        .map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `habit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}