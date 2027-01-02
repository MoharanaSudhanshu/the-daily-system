import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Flame,
  CheckCircle2,
  Timer,
  ArrowUpRight,
  Calendar,
  Activity,
} from 'lucide-react';

interface HeroBannerProps {
  name: string;
  streak: number;
  longestStreak?: number;
  dailyPct: number;
  completedHabits?: number;
  totalHabits?: number;
  openTasksCount?: number;
  focusMinutesToday?: number | null;
}

export function HeroBanner({
  name,
  streak,
  longestStreak,
  dailyPct,
  completedHabits,
  totalHabits,
  openTasksCount,
  focusMinutesToday = null,
}: HeroBannerProps) {
  const { greeting, subline } = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return {
        greeting: 'Good Morning',
        subline: 'Execute the fundamentals early. Build momentum.',
      };
    }
    if (hour >= 12 && hour < 17) {
      return {
        greeting: 'Good Afternoon',
        subline: 'Build consistency. Make every day count.',
      };
    }
    if (hour >= 17 && hour < 21) {
      return {
        greeting: 'Good Evening',
        subline: 'Finish with discipline. Close out your priorities.',
      };
    }
    return {
      greeting: 'Good Night',
      subline: 'Recovery drives output. Prepare for tomorrow.',
    };
  }, []);

  const contextualInsight = useMemo(() => {
    const hasHabitCounts =
      typeof completedHabits === 'number' && typeof totalHabits === 'number';

    if (hasHabitCounts && totalHabits > 0 && completedHabits === totalHabits) {
      return {
        text: 'All scheduled habits completed today.',
        dotColor: 'bg-[#588157]',
      };
    }
    if (typeof openTasksCount === 'number' && openTasksCount > 0) {
      return {
        text: `${openTasksCount} important task${openTasksCount === 1 ? '' : 's'} remaining today.`,
        dotColor: 'bg-[#d48b6c]',
      };
    }
    if (hasHabitCounts && totalHabits > 0 && completedHabits < totalHabits) {
      const rem = totalHabits - completedHabits;
      return {
        text: `${rem} scheduled habit${rem === 1 ? '' : 's'} remaining.`,
        dotColor: 'bg-[#7c5c3e]',
      };
    }
    return {
      text: 'Your system is ready for execution.',
      dotColor: 'bg-[#9e9488]',
    };
  }, [completedHabits, totalHabits, openTasksCount]);

  const formattedFocus = useMemo(() => {
    if (focusMinutesToday === null || focusMinutesToday === undefined) return null;
    if (focusMinutesToday <= 0) return '0m';
    const hrs = Math.floor(focusMinutesToday / 60);
    const mins = focusMinutesToday % 60;
    if (hrs === 0) return `${mins}m`;
    if (mins === 0) return `${hrs}h`;
    return `${hrs}h ${mins}m`;
  }, [focusMinutesToday]);

  const clampedPct = Math.max(0, Math.min(100, dailyPct));
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (clampedPct / 100) * ringCircumference;

  const streakBaseline = Math.max(longestStreak ?? 0, streak, 7);
  const streakBarPct = Math.min(100, Math.round((streak / streakBaseline) * 100));

  const todayFormatted = format(new Date(), 'EEEE, MMMM d, yyyy');

  return (
    <section
      aria-label="Daily System Overview"
      className="relative overflow-hidden rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-white/10 dark:bg-[#161c18] sm:p-7"
    >
      {/* Top hairline espresso-to-sage accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#7c5c3e] via-[#588157] to-transparent opacity-80"
      />

      {/* Subtle parchment architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-10"
        style={{
          backgroundImage:
            'linear-gradient(to right, #dfd8cb 1px, transparent 1px), linear-gradient(to bottom, #dfd8cb 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse 65% 90% at 52% 50%, #000 10%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 65% 90% at 52% 50%, #000 10%, transparent 78%)',
        }}
      />

      {/* Soft warm amber ambient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-[42%] h-56 w-56 rounded-full bg-[#d48b6c]/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        {/* LEFT SECTION: Branding, Greeting, Date, Insight */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7c5c3e] dark:text-[#d8c3ab]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7c5c3e] dark:bg-[#d8c3ab]" />
              The Daily System
            </span>
            <span className="hidden h-3 w-px bg-[#dfd8cb] dark:bg-white/15 sm:inline-block" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
              <Calendar className="h-3.5 w-3.5 text-[#9e9488]" />
              {todayFormatted}
            </span>
          </div>

          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-[34px] sm:leading-tight">
              {greeting}, {name}
            </h1>
            <p className="mt-1 text-sm font-normal text-[#7c7063] dark:text-[#a69e92]">
              {subline}
            </p>
          </div>

          {/* Contextual Insight + Quick Action */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e6dfd3] bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#5e5246] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${contextualInsight.dotColor}`} />
              <span>{contextualInsight.text}</span>
            </div>

            <Link
              to="/focus"
              className="group inline-flex items-center gap-1 rounded-full border border-[#dfd8cb] bg-[#efe5d8]/70 px-3.5 py-1.5 text-xs font-semibold text-[#7c5c3e] transition-all duration-200 hover:border-[#7c5c3e]/50 hover:bg-[#efe5d8] focus:outline-none focus:ring-2 focus:ring-[#7c5c3e]/20 dark:border-white/10 dark:bg-white/10 dark:text-[#d8c3ab]"
            >
              Start Focus
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
            </Link>
          </div>
        </div>

        {/* CENTER SECTION: Minimal Geometric Architectural Divider (Desktop) */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 items-center justify-center px-2 xl:flex"
        >
          <svg
            width="64"
            height="96"
            viewBox="0 0 64 96"
            fill="none"
            className="text-[#d6cfc2] dark:text-white/15"
          >
            <line
              x1="32"
              y1="4"
              x2="32"
              y2="92"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <rect
              x="20"
              y="36"
              width="24"
              height="24"
              rx="4"
              transform="rotate(45 32 48)"
              stroke="#7c5c3e"
              strokeOpacity="0.35"
              strokeWidth="1.25"
              fill="#faf7f0"
            />
            <circle cx="32" cy="48" r="3" fill="#7c5c3e" />
          </svg>
        </div>

        {/* RIGHT SECTION: Editorial Metric Widgets */}
        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:shrink-0 ${
            formattedFocus !== null ? 'md:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {/* 1. Streak Widget */}
          <div className="flex min-w-[152px] flex-col justify-between rounded-2xl border border-[#e6dfd3] bg-white/80 p-3.5 transition-colors duration-200 hover:border-[#c9bcaa] dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7063] dark:text-[#a69e92]">
                Streak
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#f7ebe4] text-[#8c5238] dark:bg-[#33241d] dark:text-[#e3b098]">
                <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="font-serif text-3xl font-semibold leading-none tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
                {streak}
              </span>
              <span className="text-xs font-medium text-[#7c7063] dark:text-[#a69e92]">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>

            <div className="mt-2.5 space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8e2d5] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#d48b6c] transition-all duration-700 ease-out motion-reduce:transition-none"
                  style={{ width: `${streak > 0 ? Math.max(streakBarPct, 8) : 0}%` }}
                />
              </div>
              <p className="text-[10px] font-medium tabular-nums text-[#9e9488] dark:text-[#a69e92]">
                {typeof longestStreak === 'number' ? `Best: ${longestStreak}d` : 'Active streak'}
              </p>
            </div>
          </div>

          {/* 2. Today's Completion Widget */}
          <div className="flex min-w-[168px] flex-col justify-between rounded-2xl border border-[#e6dfd3] bg-white/80 p-3.5 transition-colors duration-200 hover:border-[#c9bcaa] dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7063] dark:text-[#a69e92]">
                Today
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#e8f1eb] text-[#3e6b4d] dark:bg-[#1a2b20] dark:text-[#9ccca9]">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <div className="relative h-11 w-11 shrink-0">
                <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    className="text-[#e8e2d5] dark:text-white/10"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="#588157"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
                  />
                </svg>
                <Activity className="absolute inset-0 m-auto h-3.5 w-3.5 text-[#588157]" />
              </div>

              <div className="min-w-0">
                <p className="font-serif text-3xl font-semibold leading-none tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
                  {clampedPct}%
                </p>
                <p className="mt-1 truncate text-[10px] font-medium tabular-nums text-[#9e9488] dark:text-[#a69e92]">
                  {typeof completedHabits === 'number' && typeof totalHabits === 'number'
                    ? `${completedHabits}/${totalHabits} completed`
                    : 'Completion rate'}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Live Focus Indicator */}
          {formattedFocus !== null && (
            <div className="flex min-w-[148px] flex-col justify-between rounded-2xl border border-[#e6dfd3] bg-white/80 p-3.5 transition-colors duration-200 hover:border-[#c9bcaa] dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7063] dark:text-[#a69e92]">
                  Focus Today
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#e8f1f8] text-[#3b6a8c] dark:bg-[#1a2834] dark:text-[#9cc5e3]">
                  <Timer className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </div>

              <div className="mt-2.5">
                <p className="font-serif text-3xl font-semibold leading-none tabular-nums text-[#2e241d] dark:text-[#f5f2eb]">
                  {formattedFocus}
                </p>
                <p className="mt-2 text-[10px] font-medium text-[#9e9488] dark:text-[#a69e92]">
                  Recorded sessions
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}