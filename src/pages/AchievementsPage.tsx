import { useEffect, useState } from 'react';
import { Trophy, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export function AchievementsPage() {
  const { user } = useAuth();
  const [completedHabits, setCompletedHabits] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [focusCount, setFocusCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('habit_logs').select('log_date').eq('status', 'completed'),
      supabase.from('focus_sessions').select('id', { count: 'exact', head: true }).eq('completed', true),
    ]).then(([hRes, fRes]) => {
      const dates = Array.from(new Set((hRes.data || []).map((r: { log_date: string }) => r.log_date))).sort();
      setCompletedHabits((hRes.data || []).length);
      setFocusCount(fRes.count ?? 0);

      let maxStreak = 0;
      let cur = 0;
      for (let i = 0; i < dates.length; i++) {
        if (i === 0) {
          cur = 1;
        } else {
          const prev = new Date(dates[i - 1] + 'T00:00:00').getTime();
          const now = new Date(dates[i] + 'T00:00:00').getTime();
          cur = Math.round((now - prev) / 86400000) === 1 ? cur + 1 : 1;
        }
        if (cur > maxStreak) maxStreak = cur;
      }
      setLongestStreak(maxStreak);
    });
  }, [user]);

  const milestones = [
    { title: 'First Habit Completed', desc: 'Complete your very first habit log.', unlocked: completedHabits >= 1 },
    { title: '7-Day Streak', desc: 'Stay consistent for 7 consecutive days.', unlocked: longestStreak >= 7 },
    { title: '30-Day Streak', desc: 'One full month of daily discipline.', unlocked: longestStreak >= 30 },
    { title: '100-Day Streak', desc: 'Unbreakable momentum across 100 days.', unlocked: longestStreak >= 100 },
    { title: '365-Day Streak', desc: 'A full year of consistency.', unlocked: longestStreak >= 365 },
    { title: 'Deep Focus Starter', desc: 'Finish 5 Pomodoro focus sessions.', unlocked: focusCount >= 5 },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Achievements</h1>
        <p className="text-sm text-text-secondary">
          Longest recorded streak: <span className="font-semibold text-accent">{longestStreak} days</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map((m) => (
          <div
            key={m.title}
            className={`rounded-2xl border p-5 transition ${
              m.unlocked
                ? 'border-accent/50 bg-accent/10'
                : 'border-border bg-bg-card opacity-70'
            }`}
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-bg">
              {m.unlocked ? (
                <Trophy className="h-5 w-5 text-[#D4A373]" />
              ) : (
                <Lock className="h-4 w-4 text-text-secondary" />
              )}
            </div>
            <h3 className="text-sm font-semibold">{m.title}</h3>
            <p className="mt-1 text-xs text-text-secondary">{m.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}