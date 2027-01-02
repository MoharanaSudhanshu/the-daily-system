import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ProtectedRoute } from '@/components/ui/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { HabitsPage } from '@/pages/HabitsPage';
import { YearTrackerPage } from '@/pages/YearTrackerPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { RoutinePage } from '@/pages/RoutinePage';
import { TasksPage } from '@/pages/TasksPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { WaterPage } from '@/pages/WaterPage';
import { FitnessPage } from '@/pages/FitnessPage';
import { SleepPage } from '@/pages/SleepPage';
import { StudyPage } from '@/pages/StudyPage';
import { JournalPage } from '@/pages/JournalPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { FocusPage } from '@/pages/FocusPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { AchievementsPage } from '@/pages/AchievementsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { MoneyPage } from '@/pages/MoneyPage';
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/habits" element={<HabitsPage />} />
                <Route path="/year-tracker" element={<YearTrackerPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/routines" element={<RoutinePage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/goals" element={<GoalsPage />} />
                <Route path="/fitness" element={<FitnessPage />} />
                <Route path="/water" element={<WaterPage />} />
                <Route path="/sleep" element={<SleepPage />} />
                <Route path="/study" element={<StudyPage />} />
                <Route path="/focus" element={<FocusPage />} />
                <Route path="/journal" element={<JournalPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/money" element={<MoneyPage />} />
                <Route path="/achievements" element={<AchievementsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}