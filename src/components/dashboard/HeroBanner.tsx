import { getGreeting } from '@/lib/utils';

export function HeroBanner({
  name = 'Sudhanshu',
  streak = 0,
  dailyPct = 0,
}: {
  name?: string;
  streak?: number;
  dailyPct?: number;
}) {
  const { greeting, period, quote } = getGreeting();

  const gradients = {
    morning: 'from-[#1f2933] via-[#344E41]/80 to-[#D4A373]/40',
    afternoon: 'from-[#16202a] via-[#2b4257] to-[#344E41]/70',
    evening: 'from-[#1a1f2b] via-[#3a2f3d] to-[#D4A373]/45',
    night: 'from-[#0B0F14] via-[#111827] to-[#1e2d2b]',
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${gradients[period]} p-6 md:p-8`}
    >
      {/* Minimalist layered SVG mountains */}
      <svg
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full opacity-35"
      >
        <path
          d="M0,180 L180,95 L340,145 L560,60 L780,130 L980,75 L1200,150 L1200,220 L0,220 Z"
          fill="#344E41"
        />
        <path
          d="M0,200 L220,135 L420,175 L660,105 L880,160 L1080,120 L1200,170 L1200,220 L0,220 Z"
          fill="#0B0F14"
        />
      </svg>

      {period === 'night' && (
        <div className="pointer-events-none absolute right-10 top-6 h-10 w-10 rounded-full bg-[#DAD7CD]/80 shadow-[0_0_40px_10px_rgba(218,215,205,0.2)]" />
      )}

      <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#DAD7CD]/80">
            The Daily System
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#F5F5F5] md:text-3xl">
            {greeting}, {name}
          </h2>
          <p className="mt-1.5 text-sm text-[#DAD7CD]/80">{quote}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0B0F14]/50 px-4 py-2.5 backdrop-blur-md">
            <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF]">Streak</p>
            <p className="text-lg font-semibold text-[#D4A373]">{streak} days</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0F14]/50 px-4 py-2.5 backdrop-blur-md">
            <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF]">Today</p>
            <p className="text-lg font-semibold text-[#A3B18A]">{dailyPct}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}