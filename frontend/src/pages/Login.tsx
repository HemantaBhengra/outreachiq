import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Zap } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid work email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters long.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'alex@outreachiq.io',
      password: 'password123',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setSubmitError(null);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to sign in.'
      );
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-sm">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#635BFF] text-white">
            <Zap className="h-3.5 w-3.5" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            OutreachIQ
          </span>
        </div>

        <h1 className="mt-5 text-center text-xl font-semibold tracking-tight text-[#111827]">
          Sign in to your workspace
        </h1>
        <p className="mt-1 text-center text-xs text-[#64748B]">
          Reliable Email Campaign Infrastructure.
        </p>

        <Card className="mt-6 p-6">
          <div className="mb-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-relaxed text-[#64748B]">
            Sign in with your OutreachIQ account. If the backend server is
            offline, preview mode activates automatically.
          </div>

          {submitError ? (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {submitError}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <Input
              label="Work email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-[#64748B] transition-colors hover:text-slate-900"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              {...register('password')}
            />

            <Button
              type="submit"
              isLoading={isSubmitting}
              className="w-full"
              size="md"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </Card>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-[#635BFF] hover:text-[#5249F5]"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
