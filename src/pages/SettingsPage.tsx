import { useEffect, useState } from 'react';
import { Download, Upload, Shield, Palette, LogOut, FileSpreadsheet } from 'lucide-react';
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

const ACCENT_PRESETS = ['#A3B18A', '#588157', '#D4A373', '#DAD7CD', '#6B8F71', '#8E7C68'];

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme, accentColor, setAccentColor } = useTheme();
  const [displayName, setDisplayName] = useState('Sudhanshu Sekhar Moharana');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewBackup, setPreviewBackup] = useState<BackupPayload | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.display_name) setDisplayName(data.display_name);
      });
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, display_name: displayName.trim() }, { onConflict: 'id' });
    if (error) setErrorMsg(error.message);
    else setStatusMsg('Profile updated.');
  };

  const handleExportJson = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = await exportFullBackup();
      downloadJson(payload);
      setStatusMsg('Full JSON backup downloaded.');
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await exportHabitLogsCsv();
      setStatusMsg('Habit logs CSV exported.');
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = validateBackupJson(JSON.parse(text));
      setPreviewBackup(validated);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const confirmRestore = async () => {
    if (!previewBackup || !user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const count = await restoreBackupSafe(previewBackup, user.id);
      setStatusMsg(`Restored ${count} records safely without creating duplicates.`);
      setPreviewBackup(null);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-text-secondary">
          Customize appearance, manage your profile, and back up your data.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-xs text-accent">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Profile */}
      <section className="space-y-3 rounded-2xl border border-border bg-bg-card p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Shield className="h-4 w-4 text-accent" />
          Profile & Owner Account
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="flex-1 rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            onClick={saveProfile}
            className="rounded-xl bg-accent-forest px-5 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            Save Name
          </button>
        </div>
        <p className="text-xs text-text-secondary">Signed in as: {user?.email}</p>
      </section>

      {/* Appearance */}
      <section className="space-y-4 rounded-2xl border border-border bg-bg-card p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Palette className="h-4 w-4 text-accent" />
          Appearance
        </h2>
        <div className="flex items-center justify-between">
          <span className="text-sm text-text-secondary">Theme Mode</span>
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-border bg-bg px-4 py-1.5 text-xs font-medium capitalize hover:border-accent"
          >
            {theme} Mode (Switch)
          </button>
        </div>
        <div>
          <span className="mb-2 block text-xs text-text-secondary">Accent Color</span>
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((hex) => (
              <button
                key={hex}
                onClick={() => setAccentColor(hex)}
                className={`h-8 w-8 rounded-full border-2 transition ${
                  accentColor === hex ? 'scale-110 border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Accent ${hex}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="space-y-4 rounded-2xl border border-border bg-bg-card p-6">
        <div>
          <h2 className="text-sm font-semibold">Manual Backup & Restore</h2>
          <p className="mt-1 text-xs text-text-secondary">
            Supabase Free Tier does not include automatic server backups. Export a JSON snapshot
            periodically to protect your history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportJson}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-forest px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-accent-sage disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>
          <button
            onClick={handleExportCsv}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-bg px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Habit Logs CSV
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-bg px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary">
            <Upload className="h-4 w-4" />
            Import JSON Backup
            <input type="file" accept="application/json" onChange={handleFileSelect} className="hidden" />
          </label>
        </div>

        {previewBackup && (
          <div className="space-y-3 rounded-xl border border-accent/40 bg-bg p-4">
            <p className="text-xs font-semibold">
              Backup Preview — Exported {new Date(previewBackup.exported_at).toLocaleString()}
            </p>
            <p className="text-xs text-text-secondary">
              Records will be merged safely by primary key (`upsert`) so existing records are not
              duplicated.
            </p>
            <div className="flex gap-2">
              <button
                onClick={confirmRestore}
                disabled={busy}
                className="rounded-lg bg-accent-forest px-4 py-1.5 text-xs font-medium text-[#F5F5F5]"
              >
                Confirm Restore
              </button>
              <button
                onClick={() => setPreviewBackup(null)}
                className="rounded-lg border border-border px-4 py-1.5 text-xs text-text-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Account */}
      <section className="rounded-2xl border border-border bg-bg-card p-6">
        <button
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
        >
          <LogOut className="h-4 w-4" />
          Sign Out of This Device
        </button>
      </section>
    </div>
  );
}