import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format, isToday, parseISO } from 'date-fns';
import {
  Play,
  Pause,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  Check,
  Trash2,
  AlertCircle,
  Loader2,
  Flame,
  Clock,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

type FocusMode = 'focus' | 'short_break' | 'long_break' | 'custom';

interface FocusSession {
  id: string;
  mode: FocusMode;
  duration_minutes: number;
  started_at: string;
  ended_at: string;
}

const PRESETS: Record<Exclude<FocusMode, 'custom'>, number> = {
  focus: 25,
  short_break: 5,
  long_break: 15,
};

const MODE_META: Record<
  FocusMode,
  { label: string; color: string; badgeBg: string; badgeText: string }
> = {
  focus: {
    label: 'Focus',
    color: '#588157',
    badgeBg: 'bg-[#e8f1eb] dark:bg-[#1a2b20]',
    badgeText: 'text-[#3e6b4d] dark:text-[#9ccca9]',
  },
  short_break: {
    label: 'Short Break',
    color: '#5b8db8',
    badgeBg: 'bg-[#e8f1f8] dark:bg-[#1a2834]',
    badgeText: 'text-[#3b6a8c] dark:text-[#9cc5e3]',
  },
  long_break: {
    label: 'Long Break',
    color: '#d48b6c',
    badgeBg: 'bg-[#f7ebe4] dark:bg-[#33241d]',
    badgeText: 'text-[#8c5238] dark:text-[#e3b098]',
  },
  custom: {
    label: 'Custom',
    color: '#7c5c3e',
    badgeBg: 'bg-[#efe5d8] dark:bg-white/10',
    badgeText: 'text-[#7c5c3e] dark:text-[#d8c3ab]',
  },
};

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(396, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  } catch {
    // Ignore audio context restrictions
  }
}

export function FocusPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<FocusMode>('focus');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [history, setHistory] = useState<FocusSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedBanner, setCompletedBanner] = useState(false);

  const endTimestampRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const hasLoggedRef = useRef(false);

  const activeDurationMin = mode === 'custom' ? customMinutes : PRESETS[mode];
  const totalSeconds = Math.max(1, activeDurationMin * 60);

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('focus_sessions')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(25);

    if (error) setErrorMsg(error.message);
    else if (data) setHistory(data as FocusSession[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    setLoading(true);
    supabase
      .from('focus_sessions')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(25)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setErrorMsg(error.message);
        else if (data) setHistory(data as FocusSession[]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Auto-dismiss status banner
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 4000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  const logSession = useCallback(
    async (minutesToLog: number) => {
      if (!user) return;
      const safeMins = Math.max(1, Math.round(minutesToLog));
      const started =
        startedAtRef.current || new Date(Date.now() - safeMins * 60_000).toISOString();

      setBusy(true);
      setErrorMsg(null);
      const { error } = await supabase.from('focus_sessions').insert({
        user_id: user.id,
        mode,
        duration_minutes: safeMins,
        completed: true,
        started_at: started,
        ended_at: new Date().toISOString(),
      });
      setBusy(false);

      startedAtRef.current = null;

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setStatusMsg(`Logged ${safeMins} min ${MODE_META[mode].label} session.`);
      fetchHistory();
    },
    [user, mode, fetchHistory]
  );

  // Live countdown ticker
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0 && !hasLoggedRef.current) {
        hasLoggedRef.current = true;
        setRunning(false);
        endTimestampRef.current = null;
        setCompletedBanner(true);
        if (soundEnabled) playGentleChime();
        logSession(activeDurationMin);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [running, activeDurationMin, logSession, soundEnabled]);

  // Update browser tab title while running
  useEffect(() => {
    const prevTitle = document.title;
    if (running) {
      const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
      const s = String(secondsLeft % 60).padStart(2, '0');
      document.title = `${m}:${s} · ${MODE_META[mode].label} — Daily System`;
    } else {
      document.title = prevTitle;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [running, secondsLeft, mode]);

  const selectMode = (nextMode: FocusMode) => {
    setRunning(false);
    setCompletedBanner(false);
    endTimestampRef.current = null;
    startedAtRef.current = null;
    hasLoggedRef.current = false;
    setMode(nextMode);
    setSecondsLeft((nextMode === 'custom' ? customMinutes : PRESETS[nextMode]) * 60);
  };

  const toggleRun = useCallback(() => {
    setCompletedBanner(false);
    if (running) {
      setRunning(false);
      endTimestampRef.current = null;
    } else {
      const nextSeconds = secondsLeft === 0 ? activeDurationMin * 60 : secondsLeft;
      if (secondsLeft === 0) setSecondsLeft(nextSeconds);
      if (!startedAtRef.current) startedAtRef.current = new Date().toISOString();
      hasLoggedRef.current = false;
      endTimestampRef.current = Date.now() + nextSeconds * 1000;
      setRunning(true);
    }
  }, [running, secondsLeft, activeDurationMin]);

  const resetTimer = () => {
    setRunning(false);
    setCompletedBanner(false);
    endTimestampRef.current = null;
    startedAtRef.current = null;
    hasLoggedRef.current = false;
    setSecondsLeft(activeDurationMin * 60);
  };

  const finishEarly = async () => {
    const elapsedSec = totalSeconds - secondsLeft;
    if (elapsedSec < 30) {
      setErrorMsg('Run at least 30 seconds before logging a session.');
      return;
    }
    setRunning(false);
    endTimestampRef.current = null;
    hasLoggedRef.current = true;
    const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));
    await logSession(elapsedMin);
    setSecondsLeft(activeDurationMin * 60);
    hasLoggedRef.current = false;
  };

  // Spacebar shortcut to Start / Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      e.preventDefault();
      toggleRun();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleRun]);

  const deleteSession = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.from('focus_sessions').delete().eq('id', id);
    setBusy(false);
    setConfirmDeleteId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setHistory((prev) => prev.filter((s) => s.id !== id));
    setStatusMsg('Session removed.');
  };

  const stats = useMemo(() => {
    const todaySessions = history.filter((s) => {
      try {
        return isToday(parseISO(s.started_at));
      } catch {
        return false;
      }
    });
    const todayMins = todaySessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
    const totalMins = history.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
    return {
      todayCount: todaySessions.length,
      todayHrs: (todayMins / 60).toFixed(1),
      todayMins,
      totalHrs: (totalMins / 60).toFixed(1),
    };
  }, [history]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const progress = Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds));
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);
  const meta = MODE_META[mode];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
            Focus Timer
          </h1>
          <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
            Tab-resilient Pomodoro timer with automatic session logging and live progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#e6dfd3] bg-[#faf7f0] px-3.5 py-2 text-xs font-medium text-[#5e5246] shadow-sm transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]"
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#588157]" /> : <VolumeX className="h-3.5 w-3.5 text-[#9e9488]" />}
          {soundEnabled ? 'Chime On' : 'Muted'}
        </button>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-4 py-2.5 text-xs font-medium text-[#2f5d4b] dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Today KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Sessions Today</p>
            <Flame className="h-4 w-4 text-[#d48b6c]" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : stats.todayCount}
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Focus Time Today</p>
            <Clock className="h-4 w-4 text-[#588157]" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.todayMins} min`}
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">Recent Logged</p>
            <Sparkles className="h-4 w-4 text-[#7c5c3e]" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${stats.totalHrs} hrs`}
          </p>
        </div>
      </div>

      {/* Main Timer Card */}
      <div className="flex flex-col items-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-8 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        {/* Mode Switcher */}
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {([
            ['focus', '25m Focus'],
            ['short_break', '5m Break'],
            ['long_break', '15m Long'],
            ['custom', 'Custom'],
          ] as [FocusMode, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => selectMode(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === key
                  ? 'bg-[#7c5c3e] text-white shadow-sm'
                  : 'border border-[#dfd8cb] bg-white text-[#5e5246] hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Custom Minutes Input */}
        {mode === 'custom' && !running && (
          <div className="mb-4 flex items-center gap-2 text-xs">
            <input
              type="number"
              min="1"
              max="180"
              value={customMinutes}
              onChange={(e) => {
                const raw = Number(e.target.value);
                const clamped = Number.isNaN(raw) ? 1 : Math.min(180, Math.max(1, raw));
                setCustomMinutes(clamped);
                setSecondsLeft(clamped * 60);
              }}
              className="w-20 rounded-xl border border-[#dfd8cb] bg-white px-2.5 py-1.5 text-center font-medium tabular-nums text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
            />
            <span className="text-[#7c7063] dark:text-[#a69e92]">minutes (1–180)</span>
          </div>
        )}

        {/* Circular SVG Progress Ring + Countdown */}
        <div className="relative my-2 flex h-64 w-64 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 260 260" aria-hidden="true">
            <circle
              cx="130"
              cy="130"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-[#e8e2d5] dark:text-white/10"
            />
            <circle
              cx="130"
              cy="130"
              r={ringRadius}
              fill="none"
              stroke={meta.color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-linear"
            />
          </svg>

          <div className="absolute flex flex-col items-center text-center">
            <span
              className={`mb-2 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${meta.badgeBg} ${meta.badgeText}`}
            >
              {meta.label}
            </span>
            <span className="font-serif text-6xl font-semibold tabular-nums tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
              {mins}:{secs}
            </span>
            <span className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
              {running ? 'In progress · Space to pause' : 'Ready · Space to start'}
            </span>
          </div>
        </div>

        {/* Auto-break prompt after completing Focus */}
        {completedBanner && mode === 'focus' && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#7aa68b]/40 bg-[#e8f1eb] px-4 py-2 text-xs text-[#2f5d4b] dark:bg-[#1a2b20] dark:text-[#b4d6bf]">
            <span>Nice work! Take a short breather?</span>
            <button
              type="button"
              onClick={() => selectMode('short_break')}
              className="rounded-lg bg-[#4a7859] px-2.5 py-1 font-semibold text-white hover:bg-[#3d664a]"
            >
              Start 5m Break
            </button>
          </div>
        )}

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleRun}
            className="inline-flex items-center gap-2 rounded-full bg-[#4a7859] px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3d664a]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Start Focus'}
          </button>

          {secondsLeft < totalSeconds && secondsLeft > 0 && (
            <button
              type="button"
              onClick={finishEarly}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#7c5c3e]/40 bg-[#efe5d8] px-4 py-2.5 text-xs font-semibold text-[#7c5c3e] transition hover:bg-[#e5d6c3] disabled:opacity-50 dark:bg-white/10 dark:text-[#d8c3ab]"
            >
              <Check className="h-3.5 w-3.5" />
              Finish &amp; Log
            </button>
          )}

          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-white px-4 py-2.5 text-xs font-medium text-[#5e5246] transition hover:border-[#7c5c3e] hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
        <h2 className="mb-4 flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
          <Timer className="h-4 w-4 text-[#7c5c3e]" />
          Recent Sessions
        </h2>

        {loading && (
          <div className="flex items-center justify-center py-8 text-xs text-[#7c7063]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading sessions...
          </div>
        )}

        {!loading && (
          <div className="space-y-2.5">
            {history.map((s) => {
              const sMeta = MODE_META[s.mode] ?? MODE_META.focus;
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece5d9] bg-white/80 px-4 py-3 text-xs dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${sMeta.badgeBg} ${sMeta.badgeText}`}
                    >
                      {sMeta.label}
                    </span>
                    <span className="font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
                      {s.duration_minutes} min
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-[#7c7063] dark:text-[#a69e92]">
                      {format(parseISO(s.started_at), 'MMM d, h:mm a')}
                    </span>

                    {confirmDeleteId === s.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteSession(s.id)}
                          disabled={busy}
                          className="rounded-lg bg-red-600 px-2 py-1 text-[10px] font-semibold text-white"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#dfd8cb] px-2 py-1 text-[10px] text-[#7c7063]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="rounded-lg p-1 text-[#9e9488] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                        title="Delete session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {history.length === 0 && (
              <p className="rounded-2xl border border-dashed border-[#d6cfc2] py-8 text-center text-xs text-[#7c7063] dark:border-white/15">
                No completed sessions yet. Start your first Pomodoro above!
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}