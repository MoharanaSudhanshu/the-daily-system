import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf7f0] p-4 dark:bg-[#111613]">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[#e6dfd3] bg-white/80 px-8 py-7 text-center shadow-sm dark:border-white/10 dark:bg-[#161c18]">
          <Loader2 className="h-6 w-6 animate-spin text-[#7c5c3e] dark:text-[#d8c3ab]" />
          <div className="space-y-0.5">
            <p className="font-serif text-lg font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
              The Daily System
            </p>
            <p className="text-xs tracking-wide text-[#7c7063] dark:text-[#a69e92]">
              Verifying session...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}