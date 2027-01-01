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

  // Single concise contextual insight derived strictly from real props
  const contextualInsight = useMemo(() => {
    const hasHabitCounts =
      typeof completedHabits === 'number' && typeof totalHabits === 'number';

    if (hasHabitCounts && totalHabits > 0 && completedHabits === totalHabits) {
      return {
        text: 'All scheduled habits completed today.',
        dotColor: 'bg-[#059669]',
      };
    }
    if (typeof openTasksCount === 'number' && openTasksCount > 0) {
      return {
        text: `${openTasksCount} important task${openTasksCount === 1 ? '' : 's'} remaining today.`,
        dotColor: 'bg-[#2563EB]',
      };
    }
    if (hasHabitCounts && totalHabits > 0 && completedHabits < totalHabits) {
      const rem = totalHabits - completedHabits;
      return {
        text: `${rem} scheduled habit${rem === 1 ? '' : 's'} remaining.`,
        dotColor: 'bg-[#2563EB]',
      };
    }
    return {
      text: 'Your system is ready for execution.',
      dotColor: 'bg-[#64748B]',
    };
  }, [completedHabits, totalHabits, openTasksCount]);

  // Format focus duration from real minutes
  const formattedFocus = useMemo(() => {
    if (focusMinutesToday === null || focusMinutesToday === undefined) return null;
    if (focusMinutesToday <= 0) return '0m';
    const hrs = Math.floor(focusMinutesToday / 60);
    const mins = focusMinutesToday % 60;
    if (hrs === 0) return `${mins}m`;
    if (mins === 0) return `${hrs}h`;
    return `${hrs}h ${mins}m`;
  }, [focusMinutesToday]);

  // SVG progress ring math
  const clampedPct = Math.max(0, Math.min(100, dailyPct));
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (clampedPct / 100) * ringCircumference;

  // Streak bar width (relative to longest streak or 30-day milestone)
  const streakBaseline = Math.max(longestStreak ?? 0, streak, 7);
  const streakBarPct = Math.min(100, Math.round((streak / streakBaseline) * 100));

  const todayFormatted = format(new Date(), 'EEEE, MMMM d, yyyy');

  return (
    <section
      aria-label="Daily System Overview"
      className="relative overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(37,99,235,0.12)] sm:p-7"
    >
      {/* Top hairline blue accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#1E40AF] via-[#2563EB] to-transparent opacity-90"
      />

      {/* Subtle architectural grid pattern (center/right backdrop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse 65% 90% at 52% 50%, #000 10%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 65% 90% at 52% 50%, #000 10%, transparent 78%)',
        }}
      />

      {/* Soft royal-blue ambient lighting wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-[42%] h-56 w-56 rounded-full bg-[#2563EB]/[0.05] blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        {/* LEFT SECTION: Branding, Greeting, Date, Contextual Insight */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
              The Daily System
            </span>
            <span className="hidden h-3 w-px bg-[#E2E8F0] sm:inline-block" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
              {todayFormatted}
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-[28px] sm:leading-tight">
              {greeting}, {name}
            </h1>
            <p className="mt-1 text-sm font-normal text-[#475569]">{subline}</p>
          </div>

          {/* Smart Contextual Insight + Quick Action */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${contextualInsight.dotColor}`} />
              <span>{contextualInsight.text}</span>
            </div>

            <Link
              to="/focus"
              className="group inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1E40AF] transition-all duration-200 hover:border-[#2563EB]/40 hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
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
            className="text-[#CBD5E1]"
          >
            <line x1="32" y1="4" x2="32" y2="92" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
            <rect x="20" y="36" width="24" height="24" rx="4" transform="rotate(45 32 48)" stroke="#2563EB" strokeOpacity="0.28" strokeWidth="1.25" fill="#F8FAFC" />
            <circle cx="32" cy="48" r="3" fill="#2563EB" />
          </svg>
        </div>

        {/* RIGHT SECTION: Aligned Executive Metric Widgets */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:shrink-0">
          {/* 1. Streak Widget */}
          <div className="flex min-w-[152px] flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors duration-200 hover:border-[#CBD5E1] hover:bg-[#F1F5F9]/70">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Streak
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-[#D97706]">
                <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold leading-none tabular-nums text-[#0F172A]">
                {streak}
              </span>
              <span className="text-xs font-medium text-[#64748B]">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>

            <div className="mt-2.5 space-y-1">
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#D97706] transition-all duration-700 ease-out motion-reduce:transition-none"
                  style={{ width: `${streak > 0 ? Math.max(streakBarPct, 8) : 0}%` }}
                />
              </div>
              <p className="text-[10px] font-medium text-[#64748B] tabular-nums">
                {typeof longestStreak === 'number'
                  ? `Best: ${longestStreak}d`
                  : 'Active streak'}
              </p>
            </div>
          </div>

          {/* 2. Today's Completion Widget with Progress Ring */}
          <div className="flex min-w-[168px] flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors duration-200 hover:border-[#CBD5E1] hover:bg-[#F1F5F9]/70">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Today
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-[#059669]">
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
                    stroke="#E2E8F0"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
                  />
                </svg>
                <Activity className="absolute inset-0 m-auto h-3.5 w-3.5 text-[#059669]" />
              </div>

              <div className="min-w-0">
                <p className="text-2xl font-bold leading-none tabular-nums text-[#0F172A]">
                  {clampedPct}%
                </p>
                <p className="mt-1 truncate text-[10px] font-medium text-[#64748B] tabular-nums">
                  {typeof completedHabits === 'number' && typeof totalHabits === 'number'
                    ? `${completedHabits}/${totalHabits} completed`
                    : 'Completion rate'}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Live Focus Indicator (renders only when focus tracking data is passed) */}
          {formattedFocus !== null && (
            <div className="flex min-w-[148px] flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors duration-200 hover:border-[#CBD5E1] hover:bg-[#F1F5F9]/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Focus Today
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#FFFFFF] text-[#2563EB]">
                  <Timer className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </div>

              <div className="mt-2.5">
                <p className="text-2xl font-bold leading-none tabular-nums text-[#0F172A]">
                  {formattedFocus}
                </p>
                <p className="mt-2 text-[10px] font-medium text-[#64748B]">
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