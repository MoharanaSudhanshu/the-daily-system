-- ============================================================================
-- THE DAILY SYSTEM - Initial Database Schema & Row Level Security
-- ============================================================================

create extension if not exists "pgcrypto";

-- Auto-update updated_at timestamp helper
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 1. PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Sudhanshu Sekhar Moharana',
  avatar_url text,
  tagline text not null default 'Discipline. Consistency. Growth.',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. CATEGORIES
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#A3B18A',
  icon text not null default 'Folder',
  scope text not null default 'general' check (scope in ('general', 'habit', 'task', 'goal', 'study', 'calendar')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. HABITS
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  icon text not null default 'CheckCircle2',
  color text not null default '#A3B18A',
  habit_type text not null default 'binary' check (habit_type in ('binary', 'numeric', 'duration', 'quantity', 'reduction', 'custom')),
  target_value numeric not null default 1,
  target_unit text default 'times',
  start_date date not null default current_date,
  end_date date,
  frequency text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekly', 'custom')),
  selected_weekdays integer[] not null default '{1,2,3,4,5,6,0}',
  reminder_time time,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. HABIT LOGS (historical snapshot protects stats if habit target changes)
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  completed_value numeric not null default 0,
  target_snapshot numeric not null default 1,
  status text not null default 'incomplete' check (status in ('completed', 'partial', 'incomplete', 'skipped')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

-- 5. GOALS & MILESTONES
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  goal_type text not null default 'monthly' check (goal_type in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'long-term')),
  start_date date not null default current_date,
  deadline date,
  target_value numeric not null default 100,
  current_value numeric not null default 0,
  unit text not null default '%',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  due_date date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. TASKS & SUBTASKS
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  notes text,
  due_date date,
  due_time time,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  is_completed boolean not null default false,
  completed_at timestamptz,
  recurrence_rule text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. CALENDAR EVENTS
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  color text not null default '#A3B18A',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  recurrence_rule text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. ROUTINES & ACTIVITIES
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  active_weekdays integer[] not null default '{1,2,3,4,5}',
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.routine_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  title text not null,
  description text,
  start_time time not null,
  end_time time not null,
  category text,
  priority text not null default 'medium',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. WATER, FITNESS, SLEEP, STUDY LOGS
create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  amount_ml integer not null check (amount_ml > 0),
  created_at timestamptz not null default now()
);

create table public.fitness_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  workout_type text not null,
  duration_minutes integer not null default 0,
  steps integer,
  weight_kg numeric,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  bedtime timestamptz,
  wake_time timestamptz,
  duration_hours numeric not null,
  quality integer check (quality between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table public.study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  log_date date not null default current_date,
  subject text not null,
  duration_minutes integer not null default 0,
  units_completed numeric not null default 0,
  unit_label text default 'problems',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. JOURNAL & FOCUS
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  title text,
  went_well text,
  could_improve text,
  learned text,
  grateful_for text,
  tomorrow_priority text,
  content text,
  mood text,
  productivity_rating integer check (productivity_rating between 1 and 10),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  mode text not null default 'focus' check (mode in ('focus', 'short_break', 'long_break', 'custom')),
  duration_minutes integer not null,
  completed boolean not null default true,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 11. USER SETTINGS & DASHBOARD LAYOUTS
create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  accent_color text not null default '#A3B18A',
  water_target_ml integer not null default 3000,
  sleep_target_hours numeric not null default 8,
  time_format text not null default '12h' check (time_format in ('12h', '24h')),
  date_format text not null default 'MMM d, yyyy',
  week_starts_on integer not null default 1 check (week_starts_on between 0 and 6),
  sidebar_order jsonb not null default '[]'::jsonb,
  hidden_nav_items jsonb not null default '[]'::jsonb,
  dashboard_layout jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY & OWNER-ONLY POLICIES
-- ============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'categories','habits','habit_logs','goals','goal_milestones',
    'tasks','task_subtasks','calendar_events','routines','routine_activities',
    'water_logs','fitness_logs','sleep_logs','study_logs',
    'journal_entries','focus_sessions','user_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format(
      'create policy "Owner full access on %1$I" on public.%1$I
       for all using (auth.uid() = user_id)
       with check (auth.uid() = user_id);',
      tbl
    );
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "Owner full access on profiles" on public.profiles
  for all using (auth.uid() = id)
  with check (auth.uid() = id);

-- Helpful indexes
create index idx_habits_user_status on public.habits(user_id, status);
create index idx_habit_logs_user_date on public.habit_logs(user_id, log_date);
create index idx_tasks_user_due on public.tasks(user_id, due_date, is_completed);
create index idx_goals_user_status on public.goals(user_id, status);
create index idx_calendar_user_start on public.calendar_events(user_id, start_at);
create index idx_water_user_date on public.water_logs(user_id, log_date);
create index idx_study_user_date on public.study_logs(user_id, log_date);
create index idx_journal_user_date on public.journal_entries(user_id, entry_date);