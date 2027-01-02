import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ShieldCheck,
  Lock,
  Mail,
  Loader2,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const emailOnlySchema = z.string().trim().email('Enter a valid email address first');

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { user, signIn, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: {
      email: (import.meta.env.VITE_OWNER_EMAIL as string) || '',
      password: '',
    },
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const onSubmit = async (data: LoginForm) => {
    setAuthError(null);
    setResetMessage(null);
    clearErrors();

    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (field === 'email' || field === 'password') {
          setError(field, { type: 'manual', message: issue.message });
        }
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await signIn(parsed.data.email, parsed.data.password);
      if (error) {
        setAuthError(error.message);
        return;
      }
      navigate('/', { replace: true });
    } catch (err) {
      setAuthError((err as Error).message || 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    setAuthError(null);
    setResetMessage(null);
    clearErrors('email');

    const rawEmail = getValues('email');
    const parsed = emailOnlySchema.safeParse(rawEmail);
    if (!parsed.success) {
      setError('email', { type: 'manual', message: parsed.error.issues[0].message });
      return;
    }

    setIsResetting(true);
    try {
      const { error } = await resetPassword(parsed.data);
      if (error) {
        setAuthError(error.message);
      } else {
        setResetMessage('Recovery link sent if this account is authorized.');
      }
    } catch (err) {
      setAuthError((err as Error).message || 'Could not send recovery link.');
    } finally {
      setIsResetting(false);
    }
  };

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* Soft Botanical Ambient Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#a9bfa8]/30 blur-3xl dark:bg-[#4a7859]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#d9c7ae]/40 blur-3xl dark:bg-[#7c5c3e]/15"
      />

      <div className="animate-enter relative w-full max-w-md rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-8 shadow-[0_18px_48px_-16px_rgba(46,36,29,0.14)] dark:border-white/10 dark:bg-[#161c18] sm:p-9">
        {/* Brand Header */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7c5c3e] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb]">
            Daily System
          </h1>
          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7c7063] dark:text-[#a69e92]">
            Discipline · Consistency · Growth
          </p>
        </div>

        {/* Sign-In Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Email Field */}
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-medium text-[#5e5246] dark:text-[#c9c2b8]"
            >
              Owner Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9488]" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email', {
                  onChange: () => {
                    if (errors.email) clearErrors('email');
                    if (authError) setAuthError(null);
                  },
                })}
                className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm text-[#2e241d] placeholder-[#b5ab9e] outline-none transition dark:bg-[#0f1411] dark:text-[#f5f2eb] ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#dfd8cb] focus:border-[#7c5c3e] dark:border-white/15 dark:focus:border-[#a3b18a]'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-xs font-medium text-[#5e5246] dark:text-[#c9c2b8]"
              >
                Password
              </label>
              <button
                type="button"
                onClick={handleReset}
                disabled={isResetting || isSubmitting}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7c5c3e] transition hover:underline disabled:opacity-50 dark:text-[#a3b18a]"
              >
                {isResetting && <Loader2 className="h-3 w-3 animate-spin" />}
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9488]" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••••"
                aria-invalid={Boolean(errors.password)}
                onKeyUp={handlePasswordKeyEvent}
                onKeyDown={handlePasswordKeyEvent}
                {...register('password', {
                  onChange: () => {
                    if (errors.password) clearErrors('password');
                    if (authError) setAuthError(null);
                  },
                  onBlur: () => setCapsLockOn(false),
                })}
                className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm text-[#2e241d] placeholder-[#b5ab9e] outline-none transition dark:bg-[#0f1411] dark:text-[#f5f2eb] ${
                  errors.password
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#dfd8cb] focus:border-[#7c5c3e] dark:border-white/15 dark:focus:border-[#a3b18a]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#9e9488] transition hover:text-[#2e241d] dark:hover:text-[#f5f2eb]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {capsLockOn && (
              <p className="mt-1 text-[11px] font-medium text-[#b45309] dark:text-[#fbbf24]">
                Caps Lock is on
              </p>
            )}
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Error Banner */}
          {authError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {authError}
              </span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label="Dismiss error"
                className="rounded p-0.5 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Reset Success Banner */}
          {resetMessage && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-3.5 py-2.5 text-xs font-medium text-[#2f5d4b] dark:border-[#7aa68b]/30 dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {resetMessage}
              </span>
              <button
                type="button"
                onClick={() => setResetMessage(null)}
                aria-label="Dismiss message"
                className="rounded p-0.5 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || isResetting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7c5c3e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In Securely
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-[#9e9488] dark:text-[#a69e92]">
          Private single-owner instance. Public registration is disabled.
        </p>
      </div>
    </div>
  );
}