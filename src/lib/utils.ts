import { format, isValid, parseISO } from 'date-fns';

export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassValue[];

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface GreetingResult {
  greeting: string;
  period: DayPeriod;
  quote: string;
  subtitle: string;
}

const PERIOD_QUOTES: Record<DayPeriod, readonly string[]> = {
  morning: [
    'Small actions. Extraordinary results.',
    'Begin quietly; let the first completed block set the tone.',
    'Clarity comes from doing one honest thing before noon.',
  ],
  afternoon: [
    'Focus on the system, and the outcomes follow.',
    'Protect deep work from shallow urgency.',
    'Steady momentum beats dramatic catch-up sprints.',
  ],
  evening: [
    'Consistency beats intensity every single time.',
    'Close the open loops you can, and release the rest.',
    'A calm review turns today into usable memory.',
  ],
  night: [
    'Rest well. Tomorrow is built tonight.',
    'Step away from the screen; recovery is part of the ledger.',
    'Quiet hours are for winding down, not judging the day.',
  ],
};

const PERIOD_SUBTITLES: Record<DayPeriod, string> = {
  morning: 'First light · Intention & setup',
  afternoon: 'Midday · Execution & craft',
  evening: 'Dusk · Review & closure',
  night: 'Late hours · Recovery & stillness',
};

function flattenClasses(input: ClassValue, out: string[]): void {
  if (!input) return;
  if (Array.isArray(input)) {
    for (const item of input) flattenClasses(item, out);
    return;
  }
  if (typeof input === 'string' || typeof input === 'number') {
    const trimmed = String(input).trim();
    if (trimmed) out.push(trimmed);
  }
}

/**
 * Joins conditional class names and deduplicates conflicting Tailwind utilities
 * (e.g. `px-2 px-4` -> `px-4`, `text-sm text-lg` -> `text-lg`).
 */
export function cn(...inputs: ClassValue[]): string {
  const parts: string[] = [];
  for (const input of inputs) flattenClasses(input, parts);
  const raw = parts.join(' ');
  if (!raw) return '';

  const tokens = raw.split(/\s+/);
  const map = new Map<string, string>();

  const getGroupKey = (token: string): string => {
    const base = token.includes(':') ? token.slice(token.lastIndexOf(':') + 1) : token;
    const prefix = token.slice(0, token.length - base.length);
    const utilityGroup =
      base.match(
        /^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|space-x|space-y|w|h|min-w|min-h|max-w|max-h|text|leading|tracking|rounded|border|bg|text-)/
      )?.[0] ?? base;
    return `${prefix}${utilityGroup}`;
  };

  for (const token of tokens) {
    const key = getGroupKey(token);
    if (key === token) {
      map.set(`${token}#${map.size}`, token);
    } else {
      map.set(key, token);
    }
  }

  return Array.from(map.values()).join(' ');
}

export function getGreeting(date: Date = new Date()): GreetingResult {
  const hour = date.getHours();
  const daySeed = date.getFullYear() * 366 + date.getMonth() * 31 + date.getDate();

  let period: DayPeriod;
  let greeting: string;

  if (hour >= 5 && hour < 12) {
    period = 'morning';
    greeting = 'Good Morning';
  } else if (hour >= 12 && hour < 17) {
    period = 'afternoon';
    greeting = 'Good Afternoon';
  } else if (hour >= 17 && hour < 21) {
    period = 'evening';
    greeting = 'Good Evening';
  } else {
    period = 'night';
    greeting = 'Good Night';
  }

  const pool = PERIOD_QUOTES[period];
  const quote = pool[daySeed % pool.length];

  return {
    greeting,
    period,
    quote,
    subtitle: PERIOD_SUBTITLES[period],
  };
}

export function toIsoDate(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseSafeDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : parseISO(value);
  return isValid(parsed) ? parsed : null;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-US', {
    notation: Math.abs(value) >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(value);
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

export function debounce<T extends (...args: never[]) => void>(
  fn: T,
  waitMs: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, waitMs);
  };

  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return debounced;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}