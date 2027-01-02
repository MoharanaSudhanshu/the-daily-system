import { format, addDays, subDays, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';

interface DateNavigatorProps {
  /** Format: 'yyyy-MM-dd' */
  selectedDate: string;
  onChange: (dateStr: string) => void;
  /** Prevent selecting future dates (default: true) */
  disableFuture?: boolean;
}

export function DateNavigator({
  selectedDate,
  onChange,
  disableFuture = true,
}: DateNavigatorProps) {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isToday = selectedDate === todayStr;

  const shiftDate = (days: number) => {
    const base = parseISO(selectedDate);
    const next = days > 0 ? addDays(base, days) : subDays(base, Math.abs(days));
    const nextStr = format(next, 'yyyy-MM-dd');
    if (disableFuture && nextStr > todayStr) return;
    onChange(nextStr);
  };

  return (
    <div className="glass-surface inline-flex items-center gap-1.5 rounded-2xl p-1.5">
      <button
        type="button"
        onClick={() => shiftDate(-1)}
        className="rounded-xl p-1.5 text-text-secondary transition hover:bg-black/5 hover:text-text-primary dark:hover:bg-white/5"
        aria-label="Previous day"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <label className="relative flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1 text-xs font-semibold text-text-primary hover:bg-black/5 dark:hover:bg-white/5">
        <CalendarDays className="h-3.5 w-3.5 text-accent" />
        <span>{format(parseISO(selectedDate), 'EEE, MMM d, yyyy')}</span>
        <input
          type="date"
          value={selectedDate}
          max={disableFuture ? todayStr : undefined}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>

      <button
        type="button"
        onClick={() => shiftDate(1)}
        disabled={disableFuture && isToday}
        className="rounded-xl p-1.5 text-text-secondary transition hover:bg-black/5 hover:text-text-primary disabled:opacity-30 dark:hover:bg-white/5"
        aria-label="Next day"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {!isToday && (
        <button
          type="button"
          onClick={() => onChange(todayStr)}
          className="ml-1 rounded-xl bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent transition hover:bg-accent/25"
        >
          Today
        </button>
      )}
    </div>
  );
}