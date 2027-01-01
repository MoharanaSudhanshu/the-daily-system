import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer } from 'lucide-react';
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

export function FocusPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<FocusMode>('focus');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<FocusSession[]>([]);

  const endTimestampRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);

  const fetchHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('focus_sessions')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(15);
    if (data) setHistory(data as FocusSession[]);
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  const activeDurationMin = mode === 'custom' ? customMinutes : PRESETS[mode];

  const selectMode = (nextMode: FocusMode) => {
    setRunning(false);
    endTimestampRef.current = null;
    setMode(nextMode);
    setSecondsLeft((nextMode === 'custom' ? customMinutes : PRESETS[nextMode]) * 60);
  };

  const logCompletedSession = async () => {
    if (!user) return;
    const started = startedAtRef.current || new Date(Date.now() - activeDurationMin * 60000).toISOString();
    await supabase.from('focus_sessions').insert({
      user_id: user.id,
      mode,
      duration_minutes: activeDurationMin,
      completed: true,
      started_at: started,
      ended_at: new Date().toISOString(),
    });
    startedAtRef.current = null;
    fetchHistory();
  };

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setRunning(false);
        endTimestampRef.current = null;
        logCompletedSession();
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [running]);

  const toggleRun = () => {
    if (running) {
      setRunning(false);
      endTimestampRef.current = null;
    } else {
      if (!startedAtRef.current) startedAtRef.current = new Date().toISOString();
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
      setRunning(true);
    }
  };

  const resetTimer = () => {
    setRunning(false);
    endTimestampRef.current = null;
    startedAtRef.current = null;
    setSecondsLeft(activeDurationMin * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Focus Timer</h1>
        <p className="text-sm text-text-secondary">
          Tab-resilient Pomodoro timer with automatic session logging.
        </p>
      </div>

      <div className="flex flex-col items-center rounded-2xl border border-border bg-bg-card p-8">
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {([
            ['focus', '25m Focus'],
            ['short_break', '5m Break'],
            ['long_break', '15m Long'],
            ['custom', 'Custom'],
          ] as [FocusMode, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => selectMode(key)}
              className={`rounded-xl px-4 py-1.5 text-xs font-medium transition ${
                mode === key
                  ? 'bg-accent/20 text-accent'
                  : 'border border-border bg-bg text-text-secondary hover:text-text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'custom' && !running && (
          <div className="mb-4 flex items-center gap-2 text-xs">
            <input
              type="number"
              min="1"
              max="180"
              value={customMinutes}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value));
                setCustomMinutes(v);
                setSecondsLeft(v * 60);
              }}
              className="w-20 rounded-lg border border-border bg-bg px-2.5 py-1 text-center outline-none focus:border-accent"
            />
            <span className="text-text-secondary">minutes</span>
          </div>
        )}

        <div className="my-4 font-mono text-6xl font-semibold tracking-wider text-text-primary sm:text-7xl">
          {mins}:{secs}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={toggleRun}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-forest px-6 py-2.5 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-text-secondary hover:text-text-primary"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-bg-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Timer className="h-4 w-4 text-accent" />
          Recent Sessions
        </h2>
        <div className="space-y-2">
          {history.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-xl border border-border bg-bg px-4 py-2.5 text-xs"
            >
              <span className="capitalize font-medium">{s.mode.replace('_', ' ')}</span>
              <span className="text-text-secondary">
                {s.duration_minutes} min · {new Date(s.started_at).toLocaleDateString()}
              </span>
            </div>
          ))}
          {history.length === 0 && (
            <p className="text-xs text-text-secondary">No completed sessions yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}