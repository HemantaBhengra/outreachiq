import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, rightElement, id, className = '', ...props },
  ref
) {
  const inputId = id || props.name;

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-medium text-[#111827]"
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          className={`block h-9 w-full rounded-lg border bg-white px-3 text-sm text-[#111827] placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 ${
            error
              ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
              : 'border-[#E5E7EB] focus:border-[#635BFF] focus:ring-[#635BFF]/15'
          } ${rightElement ? 'pr-9' : ''} ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {rightElement ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="mt-1 text-xs text-[#DC2626]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
});
