import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Zap } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().email('Please enter a valid work email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterFormValues) {
    setSubmitError(null);
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to create account.'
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
          Create your account
        </h1>
        <p className="mt-1 text-center text-xs text-[#64748B]">
          Reliable Email Campaign Infrastructure.
        </p>

        <Card className="mt-6 p-6">
          <div className="mb-4 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-relaxed text-[#64748B]">
            Creates an account via <code className="font-mono">/auth/signup</code>
            , or opens preview mode when the backend is offline.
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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Work email"
              type="email"
              autoComplete="email"
              placeholder="alex@company.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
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

            <Input
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              isLoading={isSubmitting}
              className="w-full"
              size="md"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        </Card>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[#635BFF] hover:text-[#5249F5]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
