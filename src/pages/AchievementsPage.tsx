import { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Lock,
  Flame,
  CheckCircle2,
  Timer,
  Sparkles,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

type FilterMode = 'all' | 'unlocked' | 'locked';

interface Milestone {
  id: string;
  title: string;
  desc: string;
  category: 'Streaks' | 'Habits' | 'Focus';
  current: number;
  target: number;
  unit: string;
  xp: number;
  unlocked: boolean;
}

const CATEGORY_STYLES: Record<Milestone['category'], string> = {
  Streaks: 'bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]',
  Habits: 'bg-[#e8f1eb] text-[#3e6b4d] dark:bg-[#1a2b20] dark:text-[#9ccca9]',
  Focus: 'bg-[#e8f1f8] text-[#3b6a8c] dark:bg-[#1a2834] dark:text-[#9cc5e3]',
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AchievementsPage() {
  const { user } = useAuth();
  const [completedHabits, setCompletedHabits] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [focusCount, setFocusCount] = useState(0);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      supabase.from('habit_logs').select('log_date').eq('status', 'completed'),
      supabase
        .from('focus_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('completed', true),
    ])
      .then(([hRes, fRes]) => {
        if (!active) return;

        const firstErr = hRes.error || fRes.error;
        if (firstErr) {
          setErrorMsg(firstErr.message);
        }

        const rows = (hRes.data || []) as { log_date: string }[];
        const dates = Array.from(new Set(rows.map((r) => r.log_date))).sort();

        setCompletedHabits(rows.length);
        setFocusCount(fRes.count ?? 0);

        // Compute longest streak
        let maxStreak = 0;
        let cur = 0;
        for (let i = 0; i < dates.length; i++) {
          if (i === 0) {
            cur = 1;
          } else {
            const prev = new Date(`${dates[i - 1]}T00:00:00`).getTime();
            const now = new Date(`${dates[i]}T00:00:00`).getTime();
            cur = Math.round((now - prev) / 86_400_000) === 1 ? cur + 1 : 1;
          }
          if (cur > maxStreak) maxStreak = cur;
        }
        setLongestStreak(maxStreak);

        // Compute current active streak (counting back from today or yesterday)
        let activeStreak = 0;
        if (dates.length > 0) {
          const todayMs = new Date(`${getTodayIso()}T00:00:00`).getTime();
          const lastDateMs = new Date(`${dates[dates.length - 1]}T00:00:00`).getTime();
          const daysSinceLast = Math.round((todayMs - lastDateMs) / 86_400_000);

          if (daysSinceLast <= 1) {
            activeStreak = 1;
            for (let i = dates.length - 1; i > 0; i--) {
              const prev = new Date(`${dates[i - 1]}T00:00:00`).getTime();
              const curr = new Date(`${dates[i]}T00:00:00`).getTime();
              if (Math.round((curr - prev) / 86_400_000) === 1) {
                activeStreak++;
              } else {
                break;
              }
            }
          }
        }
        setCurrentStreak(activeStreak);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg((err as Error).message || 'Failed to load achievements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const milestones = useMemo<Milestone[]>(
    () => [
      {
        id: 'first-habit',
        title: 'First Habit Completed',
        desc: 'Complete your very first habit log.',
        category: 'Habits',
        current: completedHabits,
        target: 1,
        unit: 'habits',
        xp: 50,
        unlocked: completedHabits >= 1,
      },
      {
        id: 'habits-25',
        title: 'Steady Rhythm',
        desc: 'Log 25 completed habits across your journey.',
        category: 'Habits',
        current: completedHabits,
        target: 25,
        unit: 'habits',
        xp: 120,
        unlocked: completedHabits >= 25,
      },
      {
        id: 'habits-100',
        title: 'Centurion',
        desc: 'Reach 100 total completed habit check-ins.',
        category: 'Habits',
        current: completedHabits,
        target: 100,
        unit: 'habits',
        xp: 300,
        unlocked: completedHabits >= 100,
      },
      {
        id: 'streak-7',
        title: '7-Day Streak',
        desc: 'Stay consistent for 7 consecutive days.',
        category: 'Streaks',
        current: longestStreak,
        target: 7,
        unit: 'days',
        xp: 150,
        unlocked: longestStreak >= 7,
      },
      {
        id: 'streak-30',
        title: '30-Day Streak',
        desc: 'One full month of daily discipline.',
        category: 'Streaks',
        current: longestStreak,
        target: 30,
        unit: 'days',
        xp: 400,
        unlocked: longestStreak >= 30,
      },
      {
        id: 'streak-100',
        title: '100-Day Streak',
        desc: 'Unbreakable momentum across 100 days.',
        category: 'Streaks',
        current: longestStreak,
        target: 100,
        unit: 'days',
        xp: 1000,
        unlocked: longestStreak >= 100,
      },
      {
        id: 'streak-365',
        title: '365-Day Streak',
        desc: 'A full year of daily consistency.',
        category: 'Streaks',
        current: longestStreak,
        target: 365,
        unit: 'days',
        xp: 2500,
        unlocked: longestStreak >= 365,
      },
      {
        id: 'focus-5',
        title: 'Deep Focus Starter',
        desc: 'Finish 5 Pomodoro focus sessions.',
        category: 'Focus',
        current: focusCount,
        target: 5,
        unit: 'sessions',
        xp: 100,
        unlocked: focusCount >= 5,
      },
      {
        id: 'focus-25',
        title: 'Deep Work Practitioner',
        desc: 'Complete 25 distraction-free focus sessions.',
        category: 'Focus',
        current: focusCount,
        target: 25,
        unit: 'sessions',
        xp: 350,
        unlocked: focusCount >= 25,
      },
    ],
    [completedHabits, longestStreak, focusCount]
  );

  const unlockedCount = milestones.filter((m) => m.unlocked).length;
  const totalXp = milestones.filter((m) => m.unlocked).reduce((s, m) => s + m.xp, 0);
  const overallPct =
    milestones.length > 0 ? Math.round((unlockedCount / milestones.length) * 100) : 0;

  const visibleMilestones = useMemo(() => {
    if (filter === 'unlocked') return milestones.filter((m) => m.unlocked);
    if (filter === 'locked') return milestones.filter((m) => !m.unlocked);
    return milestones;
  }, [milestones, filter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
            Achievements
          </h1>
          <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
            Milestones earned automatically from your streaks, habits, and deep focus sessions.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="inline-flex rounded-full border border-[#e6dfd3] bg-[#faf7f0] p-1 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          {(['all', 'unlocked', 'locked'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === mode
                  ? 'bg-[#7c5c3e] text-white shadow-sm'
                  : 'text-[#7c7063] hover:text-[#2e241d] dark:text-[#a69e92] dark:hover:text-[#f5f2eb]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded p-0.5 hover:bg-black/5"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Badges Unlocked
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
              <Trophy className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${unlockedCount}/${milestones.length}`}
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#7c5c3e] transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Streak Momentum
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : `${longestStreak}d`}
          </p>
          <p className="mt-1 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            Current active streak: <strong className="text-[#2e241d] dark:text-[#f5f2eb]">{currentStreak} days</strong>
          </p>
        </div>

        <div className="rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-5 shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              Achievement XP
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#4a7859] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
            {loading ? '—' : totalXp.toLocaleString()}
          </p>
          <p className="mt-1 flex items-center gap-2 text-[11px] text-[#9e9488] dark:text-[#a69e92]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> {completedHabits} habits
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Timer className="h-3 w-3" /> {focusCount} focus
            </span>
          </p>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] py-16 text-sm text-[#7c7063] dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading achievements...
        </div>
      )}

      {/* Milestones Grid */}
      {!loading && visibleMilestones.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMilestones.map((m) => {
            const pct = Math.min(100, Math.round((m.current / m.target) * 100));
            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-3xl border p-5 transition ${
                  m.unlocked
                    ? 'border-[#d4a373]/70 bg-[#faf7f0] shadow-sm dark:border-[#d4a373]/40 dark:bg-[#1c211d]'
                    : 'border-[#e6dfd3] bg-[#faf7f0]/70 opacity-85 dark:border-white/10 dark:bg-[#161c18]'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                        m.unlocked
                          ? 'bg-[#efe5d8] text-[#9e6b35] dark:bg-[#33271a] dark:text-[#e3b87e]'
                          : 'bg-[#ede8df] text-[#9e9488] dark:bg-white/5'
                      }`}
                    >
                      {m.unlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${CATEGORY_STYLES[m.category]}`}
                    >
                      {m.category}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                    {m.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#7c7063] dark:text-[#a69e92]">
                    {m.desc}
                  </p>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[#ece5d9] pt-3 dark:border-white/10">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="tabular-nums font-medium text-[#5e5246] dark:text-[#c9c2b8]">
                      {Math.min(m.current, m.target)} / {m.target} {m.unit}
                    </span>
                    <span
                      className={`font-semibold ${
                        m.unlocked
                          ? 'text-[#4a7859] dark:text-[#9ccca9]'
                          : 'text-[#9e9488] dark:text-[#a69e92]'
                      }`}
                    >
                      {m.unlocked ? `Unlocked · +${m.xp} XP` : `${pct}%`}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        m.unlocked ? 'bg-[#588157]' : 'bg-[#b5a38d]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty Filter State */}
      {!loading && visibleMilestones.length === 0 && (
        <div className="rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-12 text-center text-xs text-[#7c7063] dark:border-white/15 dark:bg-[#161c18]">
          No {filter} achievements to show right now.
        </div>
      )}
    </div>
  );
}