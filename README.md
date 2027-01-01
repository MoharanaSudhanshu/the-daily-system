# The Daily System

A private, executive-grade personal productivity web application built to track habits, tasks, routines, focus sessions, health metrics, and long-term goals—backed by **Supabase PostgreSQL** with strict Row-Level Security (RLS) and owner-only authentication.

---

## Key Features

### Command Dashboard

- **Executive Light-Theme Hero Banner:** Time-based dynamic greeting, contextual insight driven by real data, streak bar with best-streak tracking, animated emerald SVG completion ring, and optional live Focus Today indicator.
- **Actionable Hierarchy:** Next Best Action card, Top Three Priorities, weighted Daily Habit Completion stat, Today's Schedule, separate Habit vs. Task progress bars, Quick Actions, Weekly Performance chart (Recharts), and Upcoming Deadlines.

### Grouped Navigation (16 Modules)

| Category            | Modules                                   |
| :------------------ | :---------------------------------------- |
| **Overview**        | Dashboard, Calendar                       |
| **Productivity**    | Habits, Tasks, Daily Routine, Focus Timer |
| **Personal Growth** | Goals, Study Tracker, Journal             |
| **Health**          | Fitness, Water, Sleep                     |
| **Insights**        | Analytics, Year Tracker, Achievements     |
| **System**          | Settings                                  |

### Upgraded Calendar Module

- Supports **All-Day** events, category tags (`Festival`, `Holiday`, `Birthday`, `Study`, `Work`, `Personal`), locations, and recurrence.
- Includes a one-click **2027 Indian Festivals** preset button.

### Security & Data Privacy

- Owner-only authentication via Supabase Auth.
- Row-Level Security (RLS) enabled on all `public` tables with `auth.uid() = user_id` policies.

---

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router
- **Icons & Charts:** Lucide React, Recharts
- **Utilities:** `date-fns`
- **Backend & Database:** Supabase (PostgreSQL + Auth + RLS)
- **Hosting:** Netlify

---

## Local Development

### 1. Clone the repository

```bash
git clone https://github.com/moharanasudhanshu/the-daily-system.git
cd the-daily-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_OWNER_EMAIL=your_owner_email
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

---

## Database Setup (Supabase)

Ensure your Supabase project has RLS enabled on all `public` tables with owner-only access (`auth.uid() = user_id`). For the Calendar module, verify your `public.events` table includes the extended columns:

```sql
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS is_all_day BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'personal',
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS recurrence TEXT NOT NULL DEFAULT 'none';
```

---

## Deployment (Netlify)

1. Push the repository to a private GitHub repo.
2. Connect the repo in Netlify and configure:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Add the environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_OWNER_EMAIL`) under **Site configuration → Environment variables**.
4. Deploy and verify live authentication and database reads/writes.

---

## Author

**Sudhanshu Sekhar Moharana**  
GitHub: [@moharanasudhanshu](https://github.com/moharanasudhanshu)
