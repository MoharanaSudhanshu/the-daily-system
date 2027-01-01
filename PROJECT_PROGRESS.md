# PROJECT_PROGRESS.md — The Daily System

## Completed Features
- [x] Phase 1: Project setup (Vite, React, TypeScript, Tailwind CSS, Netlify SPA config, `.env.example`, `.gitignore`)
- [x] Phase 1: Design system (Dark/Light mode CSS variables, masculine palette)
- [x] Phase 1: Supabase client, `AuthContext`, `ProtectedRoute`, owner-only `LoginPage`
- [x] Phase 2: Full PostgreSQL schema migration (`supabase/migrations/20270101000000_initial_schema.sql`)
- [x] Phase 2: Strict Row Level Security policies (`auth.uid() = user_id`) on every table
- [x] Phase 3 (Partial): `AppShell`, collapsible `Sidebar`, mobile bottom nav, time-of-day SVG `HeroBanner`, live-query `DashboardPage`

## Current Phase
- Phase 4: Habit Management (Full CRUD) & 365/366-Day GitHub-style Yearly Heatmap

## Remaining Features
- [ ] Phase 4: Habits CRUD + Yearly Heatmap + Historical Stats
- [ ] Phase 5: Interactive Calendar (ICS export) & Daily Routine Planner
- [ ] Phase 6: Tasks (subtasks, priorities, drag-and-drop) & Goals (milestones)
- [ ] Phase 7: Water, Fitness, Sleep, and Study Trackers
- [ ] Phase 8: Journal, Pomodoro Focus Timer, Recharts Analytics, Achievements
- [ ] Phase 9: Settings, JSON/CSV Backup & Restore (with duplicate detection)
- [ ] Phase 10: Build verification, GitHub push, Netlify deployment

## Known Issues
- None yet (modules outside Dashboard are scaffolded as route placeholders pending Phases 4–9).