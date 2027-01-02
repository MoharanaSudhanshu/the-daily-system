import { useEffect, useMemo, useRef, useState } from 'react';
import { LibraryWidget } from '@/components/dashboard/LibraryWidget';
import { Link } from 'react-router-dom';
import { format, subDays, addDays } from 'date-fns';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Trash2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
type FlowerType = 'daisy' | 'tulip' | 'lavender' | 'poppy' | 'cosmos' | 'bluebell';

interface HabitRow {
  id: string;
  name: string;
  color: string;
  target_value: number;
  target_unit: string | null;
  status: string;
}

interface HabitLogRow {
  id: string;
  habit_id: string;
  log_date: string;
  status: string;
}

interface TaskRow {
  id: string;
  title: string;
  is_completed: boolean;
  due_date?: string | null;
  priority?: string | null;
}

interface EventRow {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  is_all_day?: boolean;
  category?: string;
}

interface WaterLogRow {
  id: string;
  amount_ml: number;
  log_date: string;
  created_at: string;
}

interface SleepLogRow {
  log_date: string;
  duration_hours: number;
}

interface DeadlineItem {
  id: string;
  title: string;
  event_date: string;
  category?: string;
}

const NON_DEADLINE_CATEGORIES = new Set(['festival', 'holiday', 'birthday']);

const PASTEL_PALETTES: {
  bg: string;
  wave: string;
  accent: string;
  petal: string;
  flower: FlowerType;
}[] = [
  { bg: '#e8f1f8', wave: '#7eaed3', accent: '#4a7a9d', petal: '#7eaed3', flower: 'bluebell' },
  { bg: '#f7ebe4', wave: '#d48b6c', accent: '#9e6246', petal: '#e08b6e', flower: 'daisy' },
  { bg: '#ececf7', wave: '#8f93c9', accent: '#5a5f9e', petal: '#8a8ed1', flower: 'poppy' },
  { bg: '#e8f1eb', wave: '#7aa68b', accent: '#4a7859', petal: '#72a882', flower: 'lavender' },
  { bg: '#f7e9ef', wave: '#d184a1', accent: '#965479', petal: '#d182ae', flower: 'tulip' },
  { bg: '#f5efe8', wave: '#c9a684', accent: '#856b43', petal: '#d4a373', flower: 'cosmos' },
];

function detectTimeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

const SCENE_THEMES: Record<
  TimeOfDay,
  {
    greeting: string;
    skyGradient: string;
    hillFar: string;
    hillMid: string;
    hillNear: string;
    lake: string;
    textPrimary: string;
    textSub: string;
    sunColor: string;
    isNight: boolean;
  }
> = {
  morning: {
    greeting: 'Good morning',
    skyGradient: 'from-[#8ec5e0] via-[#cce6f0] to-[#f4efe1]',
    hillFar: '#9ec4a3',
    hillMid: '#76a57d',
    hillNear: '#4d7c54',
    lake: '#b7dce8',
    textPrimary: 'text-[#1c3547]',
    textSub: 'text-[#315064]',
    sunColor: '#fde08d',
    isNight: false,
  },
  afternoon: {
    greeting: 'Good afternoon',
    skyGradient: 'from-[#78bce0] via-[#bae0f2] to-[#edf4f7]',
    hillFar: '#93c29c',
    hillMid: '#6ba074',
    hillNear: '#43734b',
    lake: '#aad4e6',
    textPrimary: 'text-[#173042]',
    textSub: 'text-[#2b4b61]',
    sunColor: '#ffd966',
    isNight: false,
  },
  evening: {
    greeting: 'Good evening',
    skyGradient: 'from-[#6f7ca6] via-[#d99e82] to-[#f5d5a4]',
    hillFar: '#7d8a78',
    hillMid: '#586e56',
    hillNear: '#3b523b',
    lake: '#d8b4a0',
    textPrimary: 'text-[#261f33]',
    textSub: 'text-[#3d314d]',
    sunColor: '#ffb366',
    isNight: false,
  },
  night: {
    greeting: 'Good night',
    skyGradient: 'from-[#161b3a] via-[#272c57] to-[#3f3d6e]',
    hillFar: '#2c3d47',
    hillMid: '#213036',
    hillNear: '#172426',
    lake: '#364669',
    textPrimary: 'text-[#f2f0fa]',
    textSub: 'text-[#c9c6e8]',
    sunColor: '#e8e6f5',
    isNight: true,
  },
};

function BotanicalFlower({
  type,
  color,
  done,
}: {
  type: FlowerType;
  color: string;
  done: boolean;
}) {
  return (
    <svg
      width="42"
      height="60"
      viewBox="0 0 40 58"
      className="pointer-events-none shrink-0 select-none overflow-visible transition-all duration-700 ease-out"
      style={{
        transform: done ? 'scale(1)' : 'scale(0.55)',
        transformOrigin: 'bottom center',
      }}
      aria-hidden="true"
    >
      <path d="M20 56 Q19 40 20 22" stroke="#5d8366" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M20 48 Q12 44 10 40 Q15 41 20 45" fill="#6b9674" />
      <path d="M20 46 Q28 42 30 38 Q25 39 20 43" fill="#588157" />

      {done ? (
        <g>
          {type === 'daisy' && (
            <g transform="translate(20, 18)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <ellipse key={deg} cx="0" cy="-8" rx="3.2" ry="6.5" fill={color} transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="4.5" fill="#e5b963" />
            </g>
          )}
          {type === 'tulip' && (
            <path d="M12 22 C12 10 15 6 20 12 C25 6 28 10 28 22 C25 26 15 26 12 22 Z" fill={color} />
          )}
          {type === 'lavender' && (
            <g fill={color}>
              <ellipse cx="20" cy="10" rx="3.2" ry="4" />
              <ellipse cx="17" cy="15" rx="3" ry="3.5" />
              <ellipse cx="23" cy="15" rx="3" ry="3.5" />
              <ellipse cx="18" cy="21" rx="3.2" ry="3.5" />
              <ellipse cx="22" cy="21" rx="3.2" ry="3.5" />
            </g>
          )}
          {type === 'poppy' && (
            <g transform="translate(20, 18)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <circle key={deg} cx="0" cy="-6.5" r="6" fill={color} opacity="0.9" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="3.8" fill="#3a2f28" />
            </g>
          )}
          {type === 'cosmos' && (
            <g transform="translate(20, 18)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="0" cy="-7.5" rx="4" ry="6.5" fill={color} transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="4" fill="#f0c969" />
            </g>
          )}
          {type === 'bluebell' && (
            <g>
              <path d="M14 22 Q14 10 20 8 Q26 10 26 22 Q23 19 20 22 Q17 19 14 22 Z" fill={color} />
              <circle cx="20" cy="20" r="2" fill="#faf7f0" opacity="0.85" />
            </g>
          )}
        </g>
      ) : (
        <circle cx="20" cy="22" r="2.8" fill="#7aa68b" />
      )}
    </svg>
  );
}

function MiniVineFlower({ color, done }: { color: string; done: boolean }) {
  if (!done) {
    return (
      <span
        className="inline-block h-2 w-2 rounded-full transition-all duration-500"
        style={{ backgroundColor: color, opacity: 0.45 }}
      />
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" className="shrink-0 transition-transform duration-300 hover:scale-125">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle key={deg} cx="10" cy="5.5" r="3.2" fill={color} transform={`rotate(${deg} 10 10)`} />
      ))}
      <circle cx="10" cy="10" r="2.5" fill="#faf7f0" />
    </svg>
  );
}

function OrchardTree({ progressPct }: { progressPct: number }) {
  const blossomPositions = [
    [100, 62], [78, 72], [122, 70], [64, 88], [136, 86],
    [88, 90], [112, 88], [54, 106], [146, 104], [74, 110],
    [126, 108], [98, 104], [62, 68], [138, 66], [100, 48],
    [84, 54], [116, 56], [48, 86], [152, 88], [92, 76],
  ];
  const visibleCount = Math.max(2, Math.round((progressPct / 100) * blossomPositions.length));

  return (
    <svg viewBox="0 0 200 170" className="h-44 w-full" aria-hidden="true">
      <ellipse cx="100" cy="154" rx="76" ry="12" fill="#8fa986" fillOpacity="0.45" />
      <path
        d="M100 154 Q98 124 100 100 Q80 86 64 78 M100 104 Q122 88 138 78 M100 112 Q100 84 100 58"
        stroke="#6b503c"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M84 90 Q70 100 58 102 M116 90 Q130 100 142 102" stroke="#6b503c" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="72" cy="88" r="24" fill="#6b996f" fillOpacity="0.7" />
      <circle cx="128" cy="86" r="24" fill="#6b996f" fillOpacity="0.7" />
      <circle cx="100" cy="68" r="28" fill="#588157" fillOpacity="0.75" />
      {blossomPositions.slice(0, visibleCount).map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r="7.5" fill={idx % 2 === 0 ? '#f4a7b9' : '#fbd0dc'} />
          <circle cx={cx} cy={cy} r="2.2" fill="#e06d8c" />
        </g>
      ))}
    </svg>
  );
}

function SleepMoonCard({
  sleepHours,
  onChangeHours,
  sleepHistory,
}: {
  sleepHours: number;
  onChangeHours: (hours: number) => void;
  sleepHistory: { label: string; hrs: number }[];
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const MIN_H = 3;
  const MAX_H = 11;
  const pct = Math.max(0, Math.min(1, (sleepHours - MIN_H) / (MAX_H - MIN_H)));

  const r = 84;
  const cx = 120;
  const cy = 116;
  const angleRad = Math.PI - pct * Math.PI;
  const moonX = cx + r * Math.cos(angleRad);
  const moonY = cy - r * Math.sin(angleRad);
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - pct);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 240;
    const y = ((clientY - rect.top) / rect.height) * 140;
    const dx = x - cx;
    const dy = cy - y;
    const theta = Math.atan2(Math.max(0, dy), dx);
    const nextPct = 1 - theta / Math.PI;
    const rawHours = MIN_H + nextPct * (MAX_H - MIN_H);
    const snapped = Math.round(rawHours * 2) / 2;
    onChangeHours(Math.max(MIN_H, Math.min(MAX_H, snapped)));
  };

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-[#171c42] via-[#252a59] to-[#343063] p-5 text-white shadow-sm">
      <div className="pointer-events-none absolute inset-0 opacity-60">
        {[
          [18, 22], [42, 48], [86, 16], [148, 28], [192, 18], [218, 52], [28, 86], [206, 94],
        ].map(([x, y], i) => (
          <span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-white"
            style={{ left: `${x / 2.4}%`, top: `${y / 1.4}%` }}
          />
        ))}
      </div>

      <div className="relative flex items-center justify-between">
        <h3 className="font-serif text-xl font-semibold">Sleep</h3>
        <span className="text-[11px] font-medium text-[#d4d1f2]">
          {sleepHours >= 7.5 ? 'Well rested ·' : sleepHours >= 6 ? 'Light rest ·' : 'Needs rest ·'}
        </span>
      </div>

      <div className="relative my-1 select-none">
        <svg
          ref={svgRef}
          viewBox="0 0 240 140"
          className="h-36 w-full cursor-pointer touch-none"
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
        >
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="sleepArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9f7aea" />
              <stop offset="100%" stopColor="#f6d8ae" />
            </linearGradient>
          </defs>
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="url(#sleepArcGrad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
          />
          <circle cx={moonX} cy={moonY} r="20" fill="rgba(255,255,255,0.12)" />
          <circle cx={moonX} cy={moonY} r="13" fill="#e9e6f5" />
          <circle cx={moonX - 4} cy={moonY - 3} r="2.5" fill="#c7c2e0" />
          <circle cx={moonX + 4} cy={moonY + 3} r="1.8" fill="#c7c2e0" />
          <text x={cx} y={cy - 18} textAnchor="middle" className="fill-white font-serif text-4xl font-semibold">
            {sleepHours}h
          </text>
          <text x={cx} y={cy + 2} textAnchor="middle" className="fill-[#b9b5e0] text-[10px]">
            Drag the moon
          </text>
        </svg>
      </div>

      <div className="relative flex items-end justify-between gap-1 pt-1">
        {sleepHistory.map((d, idx) => {
          const filled = d.hrs >= 6;
          return (
            <div key={idx} className="flex flex-col items-center gap-1">
              <div
                title={`${d.hrs}h`}
                className="h-6 w-4 rounded-full transition"
                style={{
                  background: filled
                    ? 'linear-gradient(180deg, #f6d8ae 0%, #9f7aea 100%)'
                    : 'rgba(255,255,255,0.15)',
                }}
              />
              <span className="text-[10px] font-medium text-[#c9c6e8]">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const MOOD_OPTIONS = [
  { id: 'rough', label: 'Rough', emoji: '😔' },
  { id: 'low', label: 'Low', emoji: '😕' },
  { id: 'okay', label: 'Okay', emoji: '😐' },
  { id: 'good', label: 'Good', emoji: '🙂' },
  { id: 'great', label: 'Great', emoji: '😄' },
] as const;

function HowDoYouFeelCard({ todayStr }: { todayStr: string }) {
  const storageKey = `daily_system_mood_${todayStr}`;
  const [mood, setMood] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved).mood ?? '' : '';
    } catch {
      return '';
    }
  });
  const [energy, setEnergy] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? Number(JSON.parse(saved).energy ?? 55) : 55;
    } catch {
      return 55;
    }
  });

  const saveToStorage = (nextMood: string, nextEnergy: number) => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ mood: nextMood, energy: nextEnergy })
      );
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
      <h3 className="font-serif text-[26px] font-normal tracking-tight text-[#2e241d]">
        How do you feel?
      </h3>

      {/* 5 Mood Emojis Row */}
      <div className="mt-5 flex items-center justify-between gap-1">
        {MOOD_OPTIONS.map((item) => {
          const selected = mood === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMood(item.id);
                saveToStorage(item.id, energy);
              }}
              className="group flex flex-col items-center gap-1.5 rounded-2xl px-1.5 py-1 transition"
            >
              <span
                className={`text-[32px] leading-none transition-transform duration-200 ${
                  selected
                    ? 'scale-110 opacity-100 drop-shadow-sm'
                    : mood
                      ? 'opacity-50 hover:scale-105 hover:opacity-90'
                      : 'opacity-90 hover:scale-110'
                }`}
              >
                {item.emoji}
              </span>
              <span
                className={`text-xs transition ${
                  selected ? 'font-semibold text-[#2e241d]' : 'font-normal text-[#7c7063]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Divider */}
      <div className="my-4 h-px w-full bg-[#e8e0d5]" />

      {/* Energy Slider */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#7c7063]">
          <span className="inline-flex h-3.5 w-5 items-center justify-center rounded-[3px] border border-[#9e9488]">
            <span className="h-1.5 w-2.5 rounded-[1px] bg-[#9e9488]/50" />
          </span>
          <span>How&apos;s your energy?</span>
        </div>

        <div className="relative flex h-6 items-center">
          {/* Background Track */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#e8e2d5]">
            <div
              className="h-full rounded-full bg-[#b9aa96]"
              style={{ width: `${energy}%` }}
            />
          </div>

          {/* Native Range Input (thumb perfectly centered, no lag) */}
          <input
            type="range"
            min={0}
            max={100}
            value={energy}
            onChange={(e) => setEnergy(Number(e.target.value))}
            onPointerUp={(e) => saveToStorage(mood, Number(e.currentTarget.value))}
            onKeyUp={(e) => saveToStorage(mood, Number(e.currentTarget.value))}
            aria-label="Energy level"
            className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none bg-transparent outline-none
              [&::-webkit-slider-runnable-track]:h-2
              [&::-webkit-slider-runnable-track]:bg-transparent
              [&::-webkit-slider-thumb]:-mt-[6px]
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:border-[#8f8477]
              [&::-webkit-slider-thumb]:bg-[#faf7f0]
              [&::-webkit-slider-thumb]:shadow-sm
              [&::-moz-range-track]:h-2
              [&::-moz-range-track]:bg-transparent
              [&::-moz-range-thumb]:h-5
              [&::-moz-range-thumb]:w-5
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:border-2
              [&::-moz-range-thumb]:border-[#8f8477]
              [&::-moz-range-thumb]:bg-[#faf7f0]
              [&::-moz-range-thumb]:shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayStr = format(today, 'yyyy-MM-dd');

  const [timeOverride, setTimeOverride] = useState<TimeOfDay | null>(null);
  const autoTime = detectTimeOfDay(new Date().getHours());
  const activeTime = timeOverride ?? autoTime;
  const theme = SCENE_THEMES[activeTime];

  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [logs, setLogs] = useState<HabitLogRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [todayEvents, setTodayEvents] = useState<EventRow[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<DeadlineItem[]>([]);
  const [waterLogs, setWaterLogs] = useState<WaterLogRow[]>([]);
  const [sleepHours, setSleepHours] = useState<number>(8);
  const [sleepLogs, setSleepLogs] = useState<SleepLogRow[]>([]);

  const [newHabitName, setNewHabitName] = useState('');
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('10:00');
  const [pouring, setPouring] = useState(false);

  const [breatheMins, setBreatheMins] = useState(1);
  const [breathing, setBreathing] = useState(false);
  const [breatheSecondsLeft, setBreatheSecondsLeft] = useState(60);

  const loadAll = async () => {
    if (!user) return;
    const sixteenWeeksAgo = format(subDays(today, 111), 'yyyy-MM-dd');
    const weekAgoStr = format(subDays(today, 6), 'yyyy-MM-dd');
    const nextTwoWeeksStr = format(addDays(today, 14), 'yyyy-MM-dd');

    const [hRes, lRes, tRes, eRes, wRes, sRes] = await Promise.all([
      supabase.from('habits').select('id, name, color, target_value, target_unit, status').eq('status', 'active').order('sort_order', { ascending: true }),
      supabase.from('habit_logs').select('id, habit_id, log_date, status').gte('log_date', sixteenWeeksAgo).lte('log_date', todayStr).eq('status', 'completed'),
      supabase.from('tasks').select('id, title, is_completed, due_date, priority').order('is_completed', { ascending: true }).order('created_at', { ascending: false }).limit(20),
      supabase.from('events').select('id, title, event_date, start_time, is_all_day, category').gte('event_date', todayStr).lte('event_date', nextTwoWeeksStr).order('event_date', { ascending: true }),
      supabase.from('water_logs').select('id, amount_ml, log_date, created_at').eq('log_date', todayStr).order('created_at', { ascending: false }),
      supabase.from('sleep_logs').select('log_date, duration_hours').gte('log_date', weekAgoStr).lte('log_date', todayStr),
    ]);

    if (hRes.data) setHabits(hRes.data as HabitRow[]);
    if (lRes.data) setLogs(lRes.data as HabitLogRow[]);

    const taskList = (tRes.data ?? []) as TaskRow[];
    setTasks(taskList);

    const evList = (eRes.data ?? []) as EventRow[];
    setTodayEvents(evList.filter((e) => e.event_date === todayStr));

    const eventDeadlines: DeadlineItem[] = evList
      .filter((e) => e.event_date > todayStr && !NON_DEADLINE_CATEGORIES.has((e.category ?? 'personal').toLowerCase()))
      .map((e) => ({ id: `ev-${e.id}`, title: e.title, event_date: e.event_date, category: e.category ?? 'event' }));

    const taskDeadlines: DeadlineItem[] = taskList
      .filter((t) => !t.is_completed && t.due_date && t.due_date >= todayStr)
      .map((t) => ({ id: `task-${t.id}`, title: t.title, event_date: t.due_date as string, category: 'task' }));

    setUpcomingDeadlines(
      [...eventDeadlines, ...taskDeadlines].sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, 5)
    );

    if (wRes.data) setWaterLogs(wRes.data as WaterLogRow[]);

    const sList = (sRes.data ?? []) as SleepLogRow[];
    setSleepLogs(sList);
    const todaySleep = sList.find((s) => s.log_date === todayStr);
    if (todaySleep?.duration_hours) setSleepHours(Number(todaySleep.duration_hours));
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  useEffect(() => {
    if (!breathing) return;
    const timer = setInterval(() => {
      setBreatheSecondsLeft((prev) => {
        if (prev <= 1) {
          setBreathing(false);
          return breatheMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [breathing, breatheMins]);

  const completedTodaySet = useMemo(
    () => new Set(logs.filter((l) => l.log_date === todayStr).map((l) => l.habit_id)),
    [logs, todayStr]
  );

  const completedHabitsCount = habits.filter((h) => completedTodaySet.has(h.id)).length;
  const habitPct = habits.length > 0 ? Math.round((completedHabitsCount / habits.length) * 100) : 0;

  const waterMl = useMemo(() => waterLogs.reduce((sum, w) => sum + w.amount_ml, 0), [waterLogs]);
  const glasses = Math.round(waterMl / 250);
  const waterGoalGlasses = 8;
  const waterPct = Math.min(100, Math.round((glasses / waterGoalGlasses) * 100));

  const openTasks = tasks.filter((t) => !t.is_completed);
  const topThreeTasks = tasks.slice(0, 3);
  const openTopCount = topThreeTasks.filter((t) => !t.is_completed).length;
  const doneTopCount = topThreeTasks.filter((t) => t.is_completed).length;

  const totalXpToday = completedHabitsCount * 20 + doneTopCount * 15 + (glasses >= 6 ? 15 : 0);

  const getHabitStreak = (habitId: string) => {
    const dates = new Set(logs.filter((l) => l.habit_id === habitId).map((l) => l.log_date));
    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const d = format(subDays(today, i), 'yyyy-MM-dd');
      if (dates.has(d)) streak += 1;
      else if (i === 0) continue;
      else break;
    }
    return streak;
  };

  const overallStreak = useMemo(() => {
    const activeDates = new Set(logs.map((l) => l.log_date));
    let streak = 0;
    for (let i = 0; i < 112; i++) {
      const d = format(subDays(today, i), 'yyyy-MM-dd');
      if (activeDates.has(d)) streak += 1;
      else if (i === 0) continue;
      else break;
    }
    return streak;
  }, [logs, today]);

  const weeklyChartData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(today, 6 - i);
      const iso = format(d, 'yyyy-MM-dd');
      return {
        day: format(d, 'EEE'),
        completed: logs.filter((l) => l.log_date === iso).length,
      };
    });
  }, [logs, today]);

  const sleepHistory = useMemo(() => {
    const byDate = new Map(sleepLogs.map((s) => [s.log_date, Number(s.duration_hours)]));
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(today, 6 - i);
      const iso = format(d, 'yyyy-MM-dd');
      return { label: format(d, 'EEEEE'), hrs: iso === todayStr ? sleepHours : byDate.get(iso) ?? 0 };
    });
  }, [sleepLogs, sleepHours, today, todayStr]);

  const nextBestAction =
    completedHabitsCount < habits.length
      ? {
          title: `Complete ${habits.length - completedHabitsCount} remaining habit${habits.length - completedHabitsCount === 1 ? '' : 's'}`,
          desc: `${completedHabitsCount} of ${habits.length} scheduled habits blooming today.`,
          to: '/habits',
          cta: 'Go to Habits',
          sticker: '🌿',
        }
      : openTasks.length > 0
        ? {
            title: openTasks[0].title,
            desc: `${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} left in your queue.`,
            to: '/tasks',
            cta: 'Open Tasks',
            sticker: '🎯',
          }
        : {
            title: 'Start a Deep Work Focus Session',
            desc: 'All habits and tasks are cleared for today.',
            to: '/focus',
            cta: 'Start Focus',
            sticker: '⚡',
          };

  const quickActions = [
    { to: '/habits', title: 'Check Habits', desc: `${completedHabitsCount}/${habits.length} done`, sticker: '🌸' },
    { to: '/tasks', title: 'Clear Tasks', desc: `${openTasks.length} open`, sticker: '📌' },
    { to: '/focus', title: 'Focus Session', desc: 'Deep work timer', sticker: '⏱️' },
    { to: '/water', title: 'Log Water', desc: `${glasses}/${waterGoalGlasses} glasses`, sticker: '💧' },
    { to: '/journal', title: 'Quick Journal', desc: 'Capture thoughts', sticker: '📓' },
    { to: '/money', title: 'Money Tracker', desc: 'Budgets & bills', sticker: '💸' },
  ];

  const toggleHabit = async (habit: HabitRow) => {
    if (!user) return;
    const isDone = completedTodaySet.has(habit.id);
    await supabase.from('habit_logs').upsert(
      {
        user_id: user.id,
        habit_id: habit.id,
        log_date: todayStr,
        completed_value: isDone ? 0 : habit.target_value,
        target_snapshot: habit.target_value,
        status: isDone ? 'incomplete' : 'completed',
      },
      { onConflict: 'habit_id,log_date' }
    );
    loadAll();
  };

  const addQuickHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newHabitName.trim()) return;
    await supabase.from('habits').insert({
      user_id: user.id,
      name: newHabitName.trim(),
      habit_type: 'binary',
      target_value: 1,
      start_date: todayStr,
      frequency: 'daily',
      selected_weekdays: [1, 2, 3, 4, 5, 6, 0],
      priority: 'medium',
      color: '#588157',
      sort_order: habits.length,
    });
    setNewHabitName('');
    setShowAddHabit(false);
    loadAll();
  };

  const deleteHabit = async (id: string) => {
    await supabase.from('habits').delete().eq('id', id);
    loadAll();
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTaskTitle.trim()) return;
    await supabase.from('tasks').insert({
      user_id: user.id,
      title: newTaskTitle.trim(),
      due_date: todayStr,
      is_completed: false,
    });
    setNewTaskTitle('');
    loadAll();
  };

  const toggleTask = async (task: TaskRow) => {
    await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id);
    loadAll();
  };

  const deleteTask = async (id: string) => {
    await supabase.from('tasks').delete().eq('id', id);
    loadAll();
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newEventTitle.trim()) return;
    await supabase.from('events').insert({
      user_id: user.id,
      title: newEventTitle.trim(),
      event_date: todayStr,
      start_time: newEventTime,
      is_all_day: false,
      category: 'personal',
      color: '#344e41',
    });
    setNewEventTitle('');
    setShowAddEvent(false);
    loadAll();
  };

  const deleteEvent = async (id: string) => {
    await supabase.from('events').delete().eq('id', id);
    loadAll();
  };

  const pourWater = async () => {
    if (!user) return;
    setPouring(true);
    await supabase.from('water_logs').insert({
      user_id: user.id,
      log_date: todayStr,
      amount_ml: 250,
    });
    await loadAll();
    setTimeout(() => setPouring(false), 850);
  };

  const undoWater = async () => {
    if (!waterLogs.length) return;
    await supabase.from('water_logs').delete().eq('id', waterLogs[0].id);
    loadAll();
  };

  const saveSleepHours = async (hrs: number) => {
    setSleepHours(hrs);
    if (!user) return;
    await supabase.from('sleep_logs').upsert(
      { user_id: user.id, log_date: todayStr, duration_hours: hrs, quality: 4 },
      { onConflict: 'user_id,log_date' }
    );
  };

  const heatmapDays = useMemo(() => {
    const countByDate: Record<string, number> = {};
    logs.forEach((l) => {
      countByDate[l.log_date] = (countByDate[l.log_date] || 0) + 1;
    });
    return Array.from({ length: 112 }, (_, idx) => {
      const d = subDays(today, 111 - idx);
      const iso = format(d, 'yyyy-MM-dd');
      return { iso, count: countByDate[iso] || 0 };
    });
  }, [logs, today]);

  const bodyScore = Math.min(100, Math.round((waterPct + Math.min(100, (sleepHours / 8) * 100)) / 2));
  const mindScore = habitPct;
  const lifeScore = Math.min(100, Math.round((doneTopCount / Math.max(1, topThreeTasks.length)) * 100));
  const balanceAvg = Math.round((bodyScore + mindScore + lifeScore) / 3);
  const overallProgressPct = Math.min(
    100,
    Math.round(habitPct * 0.5 + waterPct * 0.25 + Math.min(100, (sleepHours / 8) * 100) * 0.25)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* 1. AUTOMATED TIME-OF-DAY MEADOW HERO BANNER */}
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-b ${theme.skyGradient} p-6 shadow-sm transition-colors duration-700 sm:p-8`}
      >
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className={`font-serif text-3xl font-semibold tracking-tight sm:text-5xl ${theme.textPrimary}`}>
              {theme.greeting}, Sudhanshu
            </h1>
            <p className={`mt-1.5 text-xs font-medium sm:text-sm ${theme.textSub}`}>
              {format(today, 'EEEE d MMMM')}. {completedHabitsCount} of {habits.length} in bloom.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#2e241d] shadow-sm backdrop-blur">
                <Flame className="h-3.5 w-3.5 text-[#d97706]" />
                {overallStreak} days
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#2e241d] shadow-sm backdrop-blur">
                <Zap className="h-3.5 w-3.5 text-[#4a7859]" />
                {totalXpToday} XP today
              </span>
            </div>

            <div className="inline-flex items-center gap-1 rounded-full bg-white/75 p-1 shadow-sm backdrop-blur">
              {[
                { id: 'morning' as TimeOfDay, icon: Sunrise, title: 'Morning' },
                { id: 'afternoon' as TimeOfDay, icon: Sun, title: 'Afternoon' },
                { id: 'evening' as TimeOfDay, icon: Sunset, title: 'Evening' },
                { id: 'night' as TimeOfDay, icon: Moon, title: 'Night' },
              ].map(({ id, icon: Icon, title }) => (
                <button
                  key={id}
                  onClick={() => setTimeOverride((prev) => (prev === id ? null : id))}
                  title={`${title}${timeOverride === null && autoTime === id ? ' (auto)' : ''}`}
                  className={`rounded-full p-1.5 transition ${
                    activeTime === id ? 'bg-[#2e241d] text-white' : 'text-[#4a5568] hover:bg-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <svg
          viewBox="0 0 1000 190"
          className="-mx-6 -mb-6 mt-4 h-44 w-[calc(100%+3rem)] sm:-mx-8 sm:-mb-8 sm:h-52 sm:w-[calc(100%+4rem)]"
          preserveAspectRatio="xMidYMax slice"
        >
          <circle cx="945" cy="88" r="32" fill={theme.sunColor} opacity={theme.isNight ? 0.95 : 0.92} />
          {!theme.isNight && (
            <g stroke={theme.sunColor} strokeWidth="2.5" opacity="0.38">
              {Array.from({ length: 16 }).map((_, i) => {
                const a = (i * 22.5 * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1="945"
                    y1="88"
                    x2={945 + Math.cos(a) * 190}
                    y2={88 + Math.sin(a) * 190}
                  />
                );
              })}
            </g>
          )}

          <g fill="white" opacity={theme.isNight ? 0.16 : 0.78}>
            <ellipse cx="445" cy="54" rx="46" ry="15" />
            <ellipse cx="468" cy="44" rx="28" ry="14" />
            <ellipse cx="145" cy="72" rx="42" ry="13" />
            <ellipse cx="170" cy="64" rx="24" ry="11" />
          </g>

          <g stroke={theme.isNight ? '#c9c6e8' : '#2d465a'} strokeWidth="1.6" fill="none" opacity="0.65">
            <path d="M515 40 Q520 35 525 40 Q530 35 535 40" />
            <path d="M532 48 Q536 44 540 48 Q544 44 548 48" />
          </g>

          <g>
            <ellipse cx="578" cy="56" rx="16" ry="20" fill="#e08b6e" />
            <ellipse cx="578" cy="56" rx="7" ry="20" fill="#f4efe1" opacity="0.82" />
            <line x1="572" y1="74" x2="574" y2="82" stroke="#5c402a" strokeWidth="1.2" />
            <line x1="584" y1="74" x2="582" y2="82" stroke="#5c402a" strokeWidth="1.2" />
            <rect x="573" y="81" width="10" height="7" rx="1.5" fill="#6b503c" />
          </g>

          <path d="M0 116 Q210 92 470 114 T1000 108 L1000 190 L0 190 Z" fill={theme.hillFar} />
          <path d="M0 130 Q320 120 680 134 L1000 128 L1000 156 L0 156 Z" fill={theme.lake} />

          {[42, 74, 108, 138, 172, 210, 246, 282].map((tx, idx) => {
            const h = 34 + (idx % 3) * 10;
            return (
              <g key={`tl-${tx}`} transform={`translate(${tx}, ${134 - h * 0.4})`}>
                <rect x="-2" y={h * 0.5} width="4" height="10" fill="#4f3d2d" />
                <polygon points={`0,-${h * 0.4} -12,${h * 0.25} 12,${h * 0.25}`} fill={theme.hillNear} />
                <polygon points={`0,-${h * 0.12} -15,${h * 0.55} 15,${h * 0.55}`} fill={theme.hillMid} />
              </g>
            );
          })}

          {[712, 746, 782, 875, 912, 948, 980].map((tx, idx) => {
            const h = 36 + (idx % 2) * 10;
            return (
              <g key={`tr-${tx}`} transform={`translate(${tx}, ${132 - h * 0.4})`}>
                <rect x="-2" y={h * 0.5} width="4" height="10" fill="#4f3d2d" />
                <polygon points={`0,-${h * 0.4} -13,${h * 0.25} 13,${h * 0.25}`} fill={theme.hillNear} />
                <polygon points={`0,-${h * 0.1} -16,${h * 0.56} 16,${h * 0.56}`} fill={theme.hillMid} />
              </g>
            );
          })}

          <g transform="translate(396, 136)">
            <path d="M0 0 L20 0 L16 6 L4 6 Z" fill="#8a5d3b" />
            <path d="M9 -1 L9 -17 L18 -2 Z" fill="#faf7f0" />
            <path d="M7 -1 L7 -12 L1 -2 Z" fill="#e6dfd3" />
          </g>

          <path d="M0 144 Q250 128 530 148 T1000 138 L1000 190 L0 190 Z" fill={theme.hillMid} />
          <path d="M0 160 Q320 148 650 164 T1000 154 L1000 190 L0 190 Z" fill={theme.hillNear} />

          <g transform="translate(806, 98)">
            <circle cx="28" cy="-4" r="4" fill="white" opacity="0.55" />
            <circle cx="33" cy="-12" r="5.5" fill="white" opacity="0.38" />
            <rect x="24" y="4" width="6" height="14" fill="#8a5d3b" />
            <rect x="0" y="20" width="38" height="24" rx="1" fill="#f7f2e6" />
            <polygon points="-6,21 19,2 44,21" fill="#c25e4a" />
            <rect x="15" y="29" width="8" height="15" rx="1" fill="#8a5d3b" />
            <rect x="5" y="26" width="7" height="7" rx="1" fill="#f4d35e" />
            <rect x="26" y="26" width="7" height="7" rx="1" fill="#f4d35e" />
          </g>

          {habits.slice(0, 8).map((h, i) => {
            const done = completedTodaySet.has(h.id);
            const pal = PASTEL_PALETTES[i % PASTEL_PALETTES.length];
            const fx = 96 + i * 92;
            return (
              <g key={h.id} transform={`translate(${fx}, 110)`}>
                <line x1="0" y1="62" x2="0" y2="28" stroke="#3a6140" strokeWidth="3.2" />
                <path d="M0 50 Q-10 44 -12 36 Q-4 38 0 46" fill="#588157" />
                <path d="M0 44 Q10 38 12 30 Q4 32 0 40" fill="#4f7756" />
                {done ? (
                  <g>
                    {[0, 72, 144, 216, 288].map((a) => (
                      <ellipse key={a} cx="0" cy="16" rx="6" ry="10" fill={pal.petal} transform={`rotate(${a} 0 26)`} />
                    ))}
                    <circle cx="0" cy="26" r="4.8" fill="#f4d35e" />
                  </g>
                ) : (
                  <ellipse cx="0" cy="28" rx="4.5" ry="6.5" fill="#6b9670" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 2. HABITS (WITH VINE BAR & WAVE CARDS) + DRINK WATER + HOW DO YOU FEEL */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2e241d]">Habits</h2>
              <p className="text-xs text-[#7c7063]">
                {completedHabitsCount} of {habits.length} done
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Top Botanical Vine Progress Bar */}
              {habits.length > 0 && (
                <div className="hidden items-center gap-1.5 rounded-full border border-[#ece5d9] bg-white/75 px-3.5 py-1.5 sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7aa68b]/50" />
                  {habits.slice(0, 10).map((h, i) => {
                    const pal = PASTEL_PALETTES[i % PASTEL_PALETTES.length];
                    return (
                      <div key={h.id} className="flex items-center gap-1.5" title={h.name}>
                        <span className="h-px w-2.5 bg-[#c8d4c8]" />
                        <MiniVineFlower color={pal.petal} done={completedTodaySet.has(h.id)} />
                      </div>
                    );
                  })}
                  <span className="h-px w-2.5 bg-[#c8d4c8]" />
                </div>
              )}

              <button
                onClick={() => setShowAddHabit((v) => !v)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d6cfc2] bg-white text-[#2e241d] transition hover:border-[#7c5c3e]"
                title="Add habit"
              >
                {showAddHabit ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {showAddHabit && (
            <form onSubmit={addQuickHabit} className="mb-4 flex gap-2">
              <input
                required
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                placeholder="New habit (e.g., Meditation, Read 20 pages)"
                className="flex-1 rounded-xl border border-[#d6cfc2] bg-white px-3.5 py-2 text-xs outline-none focus:border-[#588157]"
              />
              <button type="submit" className="rounded-xl bg-[#344e41] px-4 py-2 text-xs font-semibold text-white">
                Add
              </button>
            </form>
          )}

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {habits.slice(0, 8).map((habit, idx) => {
              const done = completedTodaySet.has(habit.id);
              const streak = getHabitStreak(habit.id);
              const pal = PASTEL_PALETTES[idx % PASTEL_PALETTES.length];
              return (
                <div
                  key={habit.id}
                  onClick={() => toggleHabit(habit)}
                  style={{ backgroundColor: pal.bg }}
                  className="group relative flex min-h-[154px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#e8e0d5]/80 p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* Animated Liquid Wave Fill */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
                    style={{
                      height: done ? '56%' : '18%',
                      backgroundColor: pal.wave,
                      opacity: done ? 0.3 : 0.16,
                    }}
                  >
                    <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="absolute -top-[10px] left-0 h-[12px] w-full">
                      <path
                        d="M0 6 Q 15 0, 30 6 T 60 6 T 90 6 T 120 6 L 120 12 L 0 12 Z"
                        fill={pal.wave}
                      />
                    </svg>
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full border text-white transition"
                        style={{
                          backgroundColor: done ? pal.accent : 'rgba(255,255,255,0.75)',
                          borderColor: done ? pal.accent : `${pal.wave}80`,
                        }}
                      >
                        <Check className={`h-3.5 w-3.5 ${done ? 'text-white' : 'text-[#7c7063]'}`} />
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#5c5044] tabular-nums">
                        <Flame className="h-3 w-3 text-[#d97706]" />
                        {streak}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteHabit(habit.id);
                      }}
                      className="rounded p-1 text-[#7c7063] opacity-0 transition hover:text-red-600 group-hover:opacity-100"
                      title="Delete habit"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="relative z-10 mt-4 flex items-end justify-between gap-1">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#23201c]">{habit.name}</p>
                      <p className="text-[11px] text-[#5e564d]">
                        {done ? 'Done' : `${habit.target_value} ${habit.target_unit || 'times'}`}
                      </p>
                    </div>
                    <BotanicalFlower type={pal.flower} color={pal.petal} done={done} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Drink Water + How do you feel? */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="flex flex-col justify-between rounded-3xl border border-[#d9e5ef] bg-[#f4f8fb] p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1e2d3b]">Drink water</h2>
                <p className="text-xs text-[#5e7285]">
                  <strong>{glasses}</strong> of {waterGoalGlasses} glasses ({waterMl} ml)
                </p>
              </div>
              <svg viewBox="0 0 60 44" className={`h-10 w-11 text-[#6ca6cd] ${pouring ? 'animate-bounce' : ''}`}>
                <path
                  d="M14 10 L42 10 L36 36 L20 36 Z"
                  fill="currentColor"
                  fillOpacity="0.35"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M42 14 Q52 16 48 26 Q44 32 37 30" fill="none" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            </div>

            <div className="my-5 flex justify-center">
              <div className="relative h-44 w-28 overflow-hidden rounded-b-[28px] rounded-t-md border-2 border-[#a8c6dc] bg-white/80 shadow-inner">
                <div className="pointer-events-none absolute inset-y-4 right-2 flex flex-col justify-between">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className="h-0.5 w-3 rounded bg-[#a8c6dc]/70" />
                  ))}
                </div>
                <div
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3b76a1] via-[#6ba6cf] to-[#a9d0eb] transition-all duration-700"
                  style={{ height: `${waterPct}%` }}
                >
                  {glasses > 0 && (
                    <div className="flex justify-center gap-1 pt-2 opacity-85">
                      <span className="h-4 w-4 rotate-12 rounded-sm border border-white/75 bg-white/45" />
                      <span className="h-4 w-4 -rotate-6 rounded-sm border border-white/75 bg-white/45" />
                    </div>
                  )}
                </div>
                <span className="relative z-10 flex h-full items-center justify-center text-lg font-bold text-[#1e2d3b]">
                  {waterPct}%
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={undoWater}
                disabled={!waterLogs.length}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c9d9e6] bg-white text-[#3b76a1] transition hover:bg-[#e8f1f8] disabled:opacity-40"
                aria-label="Undo glass"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                onClick={pourWater}
                className="flex-1 rounded-full bg-[#4a7ea6] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3d6d91] active:scale-95"
              >
                + Pour a glass
              </button>
            </div>
          </div>

          <HowDoYouFeelCard todayStr={todayStr} />
        </div>
      </div>

      {/* 3. NEXT BEST ACTION + QUICK ACTIONS */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm lg:col-span-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl">{nextBestAction.sticker}</span>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4a7859]">
                Next Best Action
              </span>
              <h2 className="text-sm font-bold text-[#2e241d]">{nextBestAction.title}</h2>
              <p className="text-xs text-[#7c7063]">{nextBestAction.desc}</p>
            </div>
          </div>
          <Link
            to={nextBestAction.to}
            className="inline-flex items-center gap-1 rounded-xl bg-[#344e41] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          >
            {nextBestAction.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-7 xl:grid-cols-6">
          {quickActions.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between rounded-2xl border border-[#e5dfd3] bg-[#faf7f0] p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#8a5d3b]/40"
            >
              <span className="text-lg transition-transform group-hover:scale-110">{item.sticker}</span>
              <div className="mt-2">
                <p className="truncate text-xs font-semibold text-[#2e241d]">{item.title}</p>
                <p className="truncate text-[10px] text-[#7c7063]">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 4. TOP 3 TODAY + TODAY'S SCHEDULE */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2e241d]">Top 3 today</h2>
              <p className="text-xs text-[#7c7063]">
                {doneTopCount} done, {openTopCount} to go
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#d4a373]" />
          </div>

          <div className="mt-4 space-y-2.5">
            {topThreeTasks.map((task, idx) => (
              <div
                key={task.id}
                className={`group flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition ${
                  idx === 0 && !task.is_completed
                    ? 'bg-[#8a5d3b] text-[#faf7f0] shadow-sm'
                    : 'bg-[#efeae0] text-[#2e241d]'
                }`}
              >
                <button onClick={() => toggleTask(task)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      task.is_completed ? 'bg-[#8a5d3b] text-white' : idx === 0 ? 'bg-white/20 text-white' : 'bg-white text-[#5c5044]'
                    }`}
                  >
                    {task.is_completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span className={`truncate text-sm font-medium ${task.is_completed ? 'line-through opacity-60' : ''}`}>
                    {task.title}
                  </span>
                </button>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                  title="Delete priority"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addTask} className="mt-3 flex gap-2">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add priority task..."
              className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs text-[#2e241d] outline-none focus:border-[#8a5d3b]"
            />
            <button type="submit" className="rounded-xl bg-[#8a5d3b] px-3 py-2 text-xs font-semibold text-white hover:opacity-90">
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-[#d6e0e6] bg-gradient-to-b from-[#7cb3d4] via-[#d9e7ec] to-[#343c5e] p-6 text-[#1e2d3b] shadow-sm lg:col-span-7">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1a2c3c]">Today&apos;s schedule</h2>
              <p className="text-xs text-[#2d465a]">
                {todayEvents.length} event{todayEvents.length === 1 ? '' : 's'} planned
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/calendar" className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#1a2c3c] backdrop-blur hover:bg-white">
                Open day
              </Link>
              <button
                onClick={() => setShowAddEvent((v) => !v)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#1a2c3c] shadow hover:scale-105"
              >
                {showAddEvent ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {showAddEvent && (
            <form onSubmit={addEvent} className="mt-3 flex flex-wrap gap-2 rounded-2xl bg-white/90 p-2.5 shadow backdrop-blur">
              <input
                required
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Event title"
                className="flex-1 rounded-lg border border-[#dce2e8] px-2.5 py-1.5 text-xs outline-none"
              />
              <input
                type="time"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
                className="rounded-lg border border-[#dce2e8] px-2 py-1.5 text-xs outline-none"
              />
              <button type="submit" className="rounded-lg bg-[#2f5d4b] px-3 py-1.5 text-xs font-semibold text-white">
                Add
              </button>
            </form>
          )}

          <div className="relative z-10 mt-6 flex flex-wrap gap-2.5">
            {todayEvents.length === 0 ? (
              <span className="rounded-2xl bg-white/85 px-4 py-2 text-xs text-[#2d465a] shadow-sm">
                Clear sky — click + to schedule a block.
              </span>
            ) : (
              todayEvents.map((ev) => (
                <div key={ev.id} className="group flex items-center gap-2 rounded-2xl bg-white/95 px-3.5 py-2 text-xs shadow-sm">
                  <div>
                    <p className="font-semibold text-[#1e2d3b]">{ev.title}</p>
                    <p className="text-[10px] text-[#5e7285]">
                      {ev.is_all_day ? 'All day' : ev.start_time?.slice(0, 5) ?? 'Today'}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteEvent(ev.id)}
                    className="ml-1 text-[#9ca3af] opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                    title="Delete event"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-10 flex justify-between text-[10px] font-medium text-white/80">
            <span>9 am</span>
            <span>Noon</span>
            <span>3 pm</span>
            <span>6 pm</span>
            <span>9 pm</span>
          </div>
        </div>
      </div>

      {/* 5. ORCHARD + BREATHE + LIFE BALANCE + DRAGGABLE SLEEP MOON */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-3xl border border-[#e5dfd3] bg-[#edf2ec] p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#232e24]">Orchard</h3>
              <p className="text-[11px] text-[#5c6b5e]">+{totalXpToday} XP earned today</p>
            </div>
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#4a7859]">
              {overallProgressPct}%
            </span>
          </div>
          <OrchardTree progressPct={overallProgressPct} />
        </div>

        <div className="flex flex-col items-center justify-between rounded-3xl border border-[#d9e5ef] bg-[#e8f0f6] p-5 shadow-sm">
          <div className="flex w-full items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-[#1e2d3b]">Breathe</h3>
            <Wind className="h-4 w-4 text-[#5e8aa8]" />
          </div>
          <button
            onClick={() => {
              if (!breathing) setBreatheSecondsLeft(breatheMins * 60);
              setBreathing((b) => !b);
            }}
            className="relative my-4 flex h-28 w-28 items-center justify-center rounded-full"
          >
            {[0, 45, 90, 135].map((deg) => (
              <span
                key={deg}
                className={`absolute inset-2 rounded-full bg-[#9cc5c9]/50 transition-transform duration-1000 ${breathing ? 'scale-110' : ''}`}
                style={{ transform: `rotate(${deg}deg)` }}
              />
            ))}
            <span className="relative z-10 text-sm font-semibold text-[#1e2d3b]">
              {breathing ? `${Math.floor(breatheSecondsLeft / 60)}:${String(breatheSecondsLeft % 60).padStart(2, '0')}` : 'Begin'}
            </span>
          </button>
          <div className="flex gap-1.5">
            {[1, 3, 5, 10].map((m) => (
              <button
                key={m}
                onClick={() => {
                  setBreatheMins(m);
                  setBreatheSecondsLeft(m * 60);
                  setBreathing(false);
                }}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                  breatheMins === m ? 'bg-[#2e241d] text-white' : 'bg-white/70 text-[#4a5568] hover:bg-white'
                }`}
              >
                {m} min
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-5 shadow-sm">
          <h3 className="font-serif text-xl font-semibold text-[#2e241d]">Life balance</h3>
          <div className="my-2 flex items-center justify-center gap-4">
            <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
              {[
                { r: 48, pct: bodyScore, color: '#d48d5c' },
                { r: 37, pct: mindScore, color: '#9c7eb3' },
                { r: 26, pct: lifeScore, color: '#cbb16b' },
              ].map((ring) => {
                const c = 2 * Math.PI * ring.r;
                const offset = c - (ring.pct / 100) * c;
                return (
                  <g key={ring.r}>
                    <circle cx="60" cy="60" r={ring.r} fill="none" stroke="#e8e2d5" strokeWidth="8" />
                    <circle
                      cx="60"
                      cy="60"
                      r={ring.r}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={offset}
                      className="transition-all duration-700"
                    />
                  </g>
                );
              })}
              <text
                x="60"
                y="65"
                textAnchor="middle"
                className="rotate-90 fill-[#2e241d] text-lg font-bold"
                style={{ transformOrigin: '60px 60px' }}
              >
                {balanceAvg}%
              </text>
            </svg>
            <div className="space-y-1.5 text-xs">
              <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#d48d5c]" /> Body <strong>{bodyScore}%</strong></p>
              <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#9c7eb3]" /> Mind <strong>{mindScore}%</strong></p>
              <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#cbb16b]" /> Life <strong>{lifeScore}%</strong></p>
            </div>
          </div>
          <span className="text-[11px] text-[#7c7063]">Synced from water, sleep, habits &amp; tasks</span>
        </div>

        <SleepMoonCard sleepHours={sleepHours} onChangeHours={saveSleepHours} sleepHistory={sleepHistory} />
      </div>

      {/* LIBRARY WIDGET */}
      <LibraryWidget yearlyGoal={24} />

      {/* 6. WEEKLY PERFORMANCE + UPCOMING DEADLINES */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-[#2e241d]">Weekly Performance</h3>
            <span className="text-[11px] text-[#7c7063]">Habits completed (last 7 days)</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={24} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5dfd3', fontSize: 12 }} />
                <Bar dataKey="completed" radius={[8, 8, 4, 4]}>
                  {weeklyChartData.map((_, i) => (
                    <Cell key={i} fill={i === weeklyChartData.length - 1 ? '#344e41' : '#a3b18a'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#2e241d]">
              <CalendarClock className="h-4 w-4 text-[#8a5d3b]" />
              Upcoming Deadlines
            </h3>
            <Link to="/calendar" className="text-xs font-medium text-[#8a5d3b] hover:underline">
              View all
            </Link>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="mt-4 text-xs text-[#7c7063]">No upcoming deadlines in the next 14 days.</p>
          ) : (
            <ul className="space-y-2">
              {upcomingDeadlines.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#e5dfd3] bg-white px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#588157]" />
                    <span className="truncate font-medium text-[#2e241d]">{item.title}</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-[#7c7063]">
                    {format(new Date(`${item.event_date}T00:00:00`), 'MMM d')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 7. CONSISTENCY HEATMAP */}
      <div className="rounded-3xl border border-[#e5dfd3] bg-[#faf7f0] p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold text-[#2e241d]">
            Consistency, last 16 weeks
          </h3>
          <Link to="/year-tracker" className="text-xs font-medium text-[#8a5d3b] hover:underline">
            Full Year Tracker →
          </Link>
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1">
          {heatmapDays.map((d) => {
            const bg =
              d.count === 0 ? '#ebe5d9' : d.count === 1 ? '#d8c3ab' : d.count === 2 ? '#b89470' : '#8a5d3b';
            return (
              <div
                key={d.iso}
                title={`${d.iso}: ${d.count} habits completed`}
                className="h-4 w-4 rounded-[4px] transition hover:scale-110"
                style={{ backgroundColor: bg }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}