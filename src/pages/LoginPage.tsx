import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ShieldCheck, Lock, Mail, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: {
      email: (import.meta.env.VITE_OWNER_EMAIL as string) || '',
    },
  });

  const onSubmit = async (data: LoginForm) => {
    setAuthError(null);
    setResetMessage(null);
    setIsSubmitting(true);

    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) {
      setAuthError(parsed.error.issues[0].message);
      setIsSubmitting(false);
      return;
    }

    const { error } = await signIn(data.email, data.password);
    setIsSubmitting(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    navigate('/', { replace: true });
  };

  const handleReset = async () => {
    const email = getValues('email');
    if (!email) {
      setAuthError('Enter your email above to receive a recovery link.');
      return;
    }
    setAuthError(null);
    const { error } = await resetPassword(email);
    if (error) {
      setAuthError(error.message);
    } else {
      setResetMessage('Recovery link sent if this account is authorized.');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0F14] px-4">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[#344E41]/20 blur-[120px]" />

      <div className="relative w-full max-w-md rounded-2xl border border-[#252D38] bg-[#161D26]/90 p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#344E41]/60 bg-[#344E41]/20 text-[#A3B18A]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F5]">
            THE DAILY SYSTEM
          </h1>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-[#A3B18A]">
            Discipline. Consistency. Growth.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9CA3AF]">
              Owner Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className="w-full rounded-xl border border-[#252D38] bg-[#0B0F14] py-2.5 pl-10 pr-4 text-sm text-[#F5F5F5] placeholder-[#4B5563] outline-none transition focus:border-[#A3B18A]"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#9CA3AF]">Password</label>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-[#A3B18A] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                {...register('password')}
                className="w-full rounded-xl border border-[#252D38] bg-[#0B0F14] py-2.5 pl-10 pr-4 text-sm text-[#F5F5F5] placeholder-[#4B5563] outline-none transition focus:border-[#A3B18A]"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
            )}
          </div>

          {authError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {authError}
            </div>
          )}

          {resetMessage && (
            <div className="rounded-xl border border-[#A3B18A]/30 bg-[#344E41]/20 px-3.5 py-2.5 text-xs text-[#DAD7CD]">
              {resetMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#344E41] px-4 py-2.5 text-sm font-medium text-[#F5F5F5] transition hover:bg-[#588157] disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Sign In Securely
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-[#6B7280]">
          Private single-owner instance. Public registration is disabled.
        </p>
      </div>
    </div>
  );
}