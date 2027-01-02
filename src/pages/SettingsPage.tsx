import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  Shield,
  Palette,
  LogOut,
  FileSpreadsheet,
  Check,
  AlertCircle,
  X,
  SlidersHorizontal,
  Database,
  Sun,
  Moon,
  Trash2,
  Loader2,
  Clock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  BackupPayload,
  downloadJson,
  exportFullBackup,
  exportHabitLogsCsv,
  restoreBackupSafe,
  validateBackupJson,
} from '@/lib/backup';

const ACCENT_PRESETS = [
  { hex: '#7c5c3e', label: 'Espresso' },
  { hex: '#588157', label: 'Forest Sage' },
  { hex: '#A3B18A', label: 'Soft Moss' },
  { hex: '#D48B6C', label: 'Terracotta' },
  { hex: '#7EAED3', label: 'Sky Water' },
  { hex: '#8F93C9', label: 'Periwinkle' },
  { hex: '#D184A1', label: 'Blush Rose' },
];

const LAST_BACKUP_KEY = 'daily_system_last_backup_at';
const PREFS_KEY = 'daily_system_preferences';

interface UserPreferences {
  waterGoalGlasses: number;
  sleepGoalHours: number;
  yearlyBooksGoal: number;
}

const DEFAULT_PREFS: UserPreferences = {
  waterGoalGlasses: 8,
  sleepGoalHours: 8,
  yearlyBooksGoal: 24,
};

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme, accentColor, setAccentColor } = useTheme();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState('Sudhanshu Sekhar Moharana');
  const [savedName, setSavedName] = useState('Sudhanshu Sekhar Moharana');
  const [savingProfile, setSavingProfile] = useState(false);

  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_BACKUP_KEY);
    } catch {
      return null;
    }
  });

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewBackup, setPreviewBackup] = useState<BackupPayload | null>(null);
  const [busyAction, setBusyAction] = useState<'json' | 'csv' | 'restore' | null>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  // Load profile display name from Supabase
  useEffect(() => {
    if (!user) return;
    let active = true;

    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error) return;
        if (data?.display_name) {
          setDisplayName(data.display_name);
          setSavedName(data.display_name);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  // Auto-dismiss success banner after 5s
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 5000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  const hasUnsavedName = displayName.trim() !== savedName.trim();

  const saveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;
    const cleaned = displayName.trim();
    if (!cleaned) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }

    setSavingProfile(true);
    setErrorMsg(null);
    setStatusMsg(null);

    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, display_name: cleaned }, { onConflict: 'id' });

    setSavingProfile(false);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSavedName(cleaned);
      setStatusMsg('Profile name updated.');
    }
  };

  const savePreferences = (next: UserPreferences) => {
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      setStatusMsg('Daily targets saved.');
    } catch {
      setErrorMsg('Could not save preferences to local storage.');
    }
  };

  const handleExportJson = async () => {
    setBusyAction('json');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = await exportFullBackup();
      downloadJson(payload);
      const nowIso = new Date().toISOString();
      setLastBackupAt(nowIso);
      localStorage.setItem(LAST_BACKUP_KEY, nowIso);
      setStatusMsg('Full JSON backup downloaded successfully.');
    } catch (e) {
      setErrorMsg((e as Error).message || 'Failed to export JSON backup.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCsv = async () => {
    setBusyAction('csv');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await exportHabitLogsCsv();
      setStatusMsg('Habit logs CSV exported.');
    } catch (e) {
      setErrorMsg((e as Error).message || 'Failed to export CSV.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const file = e.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateBackupJson(parsed);
      setPreviewBackup(validated);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Invalid backup JSON file.');
    }
  };

  const confirmRestore = async () => {
    if (!previewBackup || !user) return;
    setBusyAction('restore');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const count = await restoreBackupSafe(previewBackup, user.id);
      setStatusMsg(`Restored ${count} record${count === 1 ? '' : 's'} safely without duplicates.`);
      setPreviewBackup(null);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Failed to restore backup.');
    } finally {
      setBusyAction(null);
    }
  };

  const clearLocalCache = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('daily_system_mood_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      setStatusMsg(
        `Cleared ${keysToRemove.length} cached mood entr${keysToRemove.length === 1 ? 'y' : 'ies'}. Your Supabase data is untouched.`
      );
    } catch {
      setErrorMsg('Could not clear local cache.');
    }
  };

  // Compute record summary for the Backup Preview card
  const previewSummary = useMemo(() => {
    if (!previewBackup) return [];
    const record = previewBackup as unknown as Record<string, unknown>;
    const dataObj =
      record.data && typeof record.data === 'object'
        ? (record.data as Record<string, unknown>)
        : record;

    return Object.entries(dataObj)
      .filter(([, val]) => Array.isArray(val))
      .map(([key, val]) => ({
        table: key.replace(/_/g, ' '),
        count: (val as unknown[]).length,
      }));
  }, [previewBackup]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Page Header */}
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
          Customize appearance, daily targets, profile details, and protect your data with backups.
        </p>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-4 py-3 text-xs font-medium text-[#2f5d4b] dark:border-[#7aa68b]/30 dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {statusMsg}
          </span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="rounded-lg p-0.5 hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded-lg p-0.5 hover:bg-black/5"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 1. Profile & Owner Account */}
      <section className="space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            <Shield className="h-4 w-4 text-[#7c5c3e] dark:text-[#a3b18a]" />
            Profile &amp; Owner Account
          </h2>
          {hasUnsavedName && (
            <span className="rounded-full bg-[#efe5d8] px-2.5 py-0.5 text-[10px] font-semibold text-[#7c5c3e]">
              Unsaved changes
            </span>
          )}
        </div>

        <form onSubmit={saveProfile} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
            className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none transition focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
          />
          <button
            type="submit"
            disabled={savingProfile || !hasUnsavedName}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7c5c3e] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#6a4d32] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            {savingProfile ? 'Saving...' : 'Save Name'}
          </button>
        </form>

        <p className="text-xs text-[#7c7063] dark:text-[#a69e92]">
          Signed in as: <strong className="font-medium text-[#2e241d] dark:text-[#f5f2eb]">{user?.email ?? '—'}</strong>
        </p>
      </section>

      {/* 2. Appearance */}
      <section className="space-y-5 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
          <Palette className="h-4 w-4 text-[#7c5c3e] dark:text-[#a3b18a]" />
          Appearance
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece5d9] bg-white/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div>
            <p className="text-sm font-medium text-[#2e241d] dark:text-[#f5f2eb]">Theme Mode</p>
            <p className="text-xs text-[#7c7063] dark:text-[#a69e92]">
              Currently using <span className="capitalize">{theme}</span> mode
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd8cb] bg-[#faf7f0] px-4 py-2 text-xs font-semibold text-[#2e241d] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/15 dark:bg-[#1e2620] dark:text-[#f5f2eb]"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-[#d4a373]" /> : <Moon className="h-3.5 w-3.5 text-[#7c5c3e]" />}
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        <div>
          <span className="mb-2.5 block text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
            Accent Color
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map(({ hex, label }) => {
              const active = accentColor?.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAccentColor(hex)}
                  title={label}
                  aria-label={`Accent color ${label}`}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    active
                      ? 'scale-110 border-[#2e241d] ring-2 ring-[#7c5c3e]/30 ring-offset-2 dark:border-white'
                      : 'border-white/70 hover:scale-105 dark:border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}

            <label
              title="Pick custom color"
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-white px-3 text-[11px] font-medium text-[#2e241d] transition hover:border-[#7c5c3e] dark:border-white/15 dark:bg-white/5 dark:text-[#f5f2eb]"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/10"
                style={{ backgroundColor: accentColor }}
              />
              Custom
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 3. Daily Targets */}
      <section className="space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            <SlidersHorizontal className="h-4 w-4 text-[#7c5c3e] dark:text-[#a3b18a]" />
            Daily Targets
          </h2>
          <p className="mt-0.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
            Saved locally on this device to personalize your dashboard goals.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5e5246] dark:text-[#c9c2b8]">
              Water goal (glasses)
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={prefs.waterGoalGlasses}
              onChange={(e) =>
                setPrefs({ ...prefs, waterGoalGlasses: Math.max(1, Number(e.target.value) || 8) })
              }
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5e5246] dark:text-[#c9c2b8]">
              Sleep target (hours)
            </label>
            <input
              type="number"
              min={4}
              max={12}
              step={0.5}
              value={prefs.sleepGoalHours}
              onChange={(e) =>
                setPrefs({ ...prefs, sleepGoalHours: Math.max(4, Number(e.target.value) || 8) })
              }
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5e5246] dark:text-[#c9c2b8]">
              Yearly reading goal (books)
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={prefs.yearlyBooksGoal}
              onChange={(e) =>
                setPrefs({ ...prefs, yearlyBooksGoal: Math.max(1, Number(e.target.value) || 24) })
              }
              className="w-full rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-sm text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => savePreferences(prefs)}
          className="rounded-xl bg-[#4a7859] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3d664a]"
        >
          Save Daily Targets
        </button>
      </section>

      {/* 4. Manual Backup & Restore */}
      <section className="space-y-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              <Database className="h-4 w-4 text-[#7c5c3e] dark:text-[#a3b18a]" />
              Manual Backup &amp; Restore
            </h2>
            <p className="mt-1 text-xs text-[#7c7063] dark:text-[#a69e92]">
              Supabase Free Tier does not include automatic server backups. Export a JSON snapshot
              periodically to protect your history.
            </p>
          </div>

          {lastBackupAt && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6dfd3] bg-white px-3 py-1 text-[11px] font-medium text-[#5e5246] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]">
              <Clock className="h-3 w-3 text-[#7c5c3e]" />
              Last backup: {new Date(lastBackupAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7c5c3e] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:opacity-50"
          >
            {busyAction === 'json' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dfd8cb] bg-white px-4 py-2.5 text-xs font-semibold text-[#2e241d] transition hover:border-[#7c5c3e] disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-[#f5f2eb]"
          >
            {busyAction === 'csv' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
            Export Habit Logs CSV
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfd8cb] bg-white px-4 py-2.5 text-xs font-semibold text-[#2e241d] transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#f5f2eb]">
            <Upload className="h-4 w-4" />
            Import JSON Backup
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {previewBackup && (
          <div className="space-y-3 rounded-2xl border border-[#7c5c3e]/40 bg-white p-4 shadow-sm dark:border-[#a3b18a]/30 dark:bg-[#0f1411]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                  Backup Preview — Exported {new Date(previewBackup.exported_at).toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
                  Records are merged safely by primary key (upsert) so existing records are never duplicated.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBackup(null)}
                className="rounded-lg p-1 text-[#7c7063] hover:bg-black/5"
                aria-label="Cancel backup preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {previewSummary.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {previewSummary.map((item) => (
                  <span
                    key={item.table}
                    className="rounded-full bg-[#efe5d8] px-2.5 py-1 text-[11px] font-medium capitalize text-[#5e5246] dark:bg-white/10 dark:text-[#d8c3ab]"
                  >
                    {item.table}: <strong>{item.count}</strong>
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={confirmRestore}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4a7859] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3d664a] disabled:opacity-50"
              >
                {busyAction === 'restore' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {busyAction === 'restore' ? 'Restoring...' : 'Confirm Restore'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewBackup(null)}
                className="rounded-xl border border-[#dfd8cb] px-4 py-2 text-xs font-medium text-[#7c7063] hover:text-[#2e241d] dark:border-white/15"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5. Cache & Account */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <button
          type="button"
          onClick={clearLocalCache}
          className="inline-flex items-center gap-2 rounded-xl border border-[#dfd8cb] bg-white px-4 py-2.5 text-xs font-medium text-[#5e5246] transition hover:border-[#7c5c3e] hover:text-[#2e241d] dark:border-white/15 dark:bg-white/5 dark:text-[#c9c2b8]"
        >
          <Trash2 className="h-4 w-4" />
          Clear Local Mood Cache
        </button>

        {!confirmSignOut ? (
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
          >
            <LogOut className="h-4 w-4" />
            Sign Out of This Device
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#7c7063] dark:text-[#a69e92]">Sign out?</span>
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Yes, Sign Out
            </button>
            <button
              type="button"
              onClick={() => setConfirmSignOut(false)}
              className="rounded-xl border border-[#dfd8cb] px-3 py-2 text-xs text-[#7c7063] dark:border-white/15"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}