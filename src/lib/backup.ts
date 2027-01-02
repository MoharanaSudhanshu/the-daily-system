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

export type BackupTable = (typeof BACKUP_TABLES)[number];

export interface BackupPayload {
  schema_version: string;
  exported_at: string;
  app: 'THE_DAILY_SYSTEM';
  data: Partial<Record<BackupTable, Record<string, unknown>[]>> &
    Record<string, Record<string, unknown>[]>;
}

const UPSERT_CHUNK_SIZE = 250;

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Defer revocation so browsers finish initiating the download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportFullBackup(
  onProgress?: (table: string, completed: number, total: number) => void
): Promise<BackupPayload> {
  const data: Record<string, Record<string, unknown>[]> = {};
  let completed = 0;
  const total = BACKUP_TABLES.length;

  await Promise.all(
    BACKUP_TABLES.map(async (table) => {
      const { data: rows, error } = await supabase.from(table).select('*');
      if (error) {
        throw new Error(`Failed to export ${table}: ${error.message}`);
      }
      data[table] = (rows ?? []) as Record<string, unknown>[];
      completed += 1;
      onProgress?.(table, completed, total);
    })
  );

  return {
    schema_version: '1.1.0',
    exported_at: new Date().toISOString(),
    app: 'THE_DAILY_SYSTEM',
    data,
  };
}

export function downloadJson(payload: BackupPayload) {
  const dateTag = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `the-daily-system-backup-${dateTag}.json`);
}

export function validateBackupJson(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid JSON structure.');
  }

  const candidate = raw as Partial<BackupPayload>;
  if (candidate.app !== 'THE_DAILY_SYSTEM') {
    throw new Error('This file is not a valid The Daily System backup.');
  }
  if (!candidate.data || typeof candidate.data !== 'object' || Array.isArray(candidate.data)) {
    throw new Error('Backup file is missing the "data" section.');
  }

  // Ensure present table keys contain arrays of row objects
  for (const [key, value] of Object.entries(candidate.data)) {
    if (!Array.isArray(value)) {
      throw new Error(`Backup table "${key}" is corrupted (expected an array).`);
    }
    const hasInvalidRow = value.some((r) => !r || typeof r !== 'object' || Array.isArray(r));
    if (hasInvalidRow) {
      throw new Error(`Backup table "${key}" contains invalid row entries.`);
    }
  }

  return candidate as BackupPayload;
}

export async function restoreBackupSafe(
  payload: BackupPayload,
  currentUserId: string,
  onProgress?: (table: string, restoredSoFar: number) => void
): Promise<number> {
  if (!currentUserId) {
    throw new Error('You must be signed in to restore a backup.');
  }

  let restoredCount = 0;

  // Restore sequentially in dependency order (categories -> habits -> habit_logs, etc.)
  for (const table of BACKUP_TABLES) {
    const rows = payload.data[table];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    // Force ownership to the authenticated owner account to satisfy RLS
    const sanitized = rows.map((row) => ({ ...row, user_id: currentUserId }));
    const conflictKey = table === 'user_settings' ? 'user_id' : 'id';

    for (let i = 0; i < sanitized.length; i += UPSERT_CHUNK_SIZE) {
      const chunk = sanitized.slice(i, i + UPSERT_CHUNK_SIZE);
      const { error } = await supabase.from(table).upsert(chunk, {
        onConflict: conflictKey,
      });
      if (error) {
        throw new Error(`Restore failed on ${table}: ${error.message}`);
      }
      restoredCount += chunk.length;
      onProgress?.(table, restoredCount);
    }
  }

  return restoredCount;
}

export async function exportHabitLogsCsv() {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('log_date,habit_id,completed_value,target_snapshot,status,notes')
    .order('log_date', { ascending: false });

  if (error) throw new Error(error.message);

  const header = [
    'log_date',
    'habit_id',
    'completed_value',
    'target_snapshot',
    'status',
    'notes',
  ] as const;

  const lines = [header.join(',')];
  for (const row of data ?? []) {
    const r = row as Record<string, unknown>;
    lines.push(
      header
        .map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
  }

  // Include UTF-8 BOM for proper Excel character decoding
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8',
  });
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `habit-logs-${dateTag}.csv`);
}