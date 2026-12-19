type ProgressTone = 'brand' | 'success' | 'warning' | 'danger';

const TONE_MAP: Record<ProgressTone, string> = {
  brand: 'bg-[#635BFF]',
  success: 'bg-emerald-600/85',
  warning: 'bg-amber-500/85',
  danger: 'bg-rose-600/85',
};

interface ProgressBarProps {
  value: number;
  tone?: ProgressTone;
  className?: string;
}

export function ProgressBar({
  value,
  tone = 'brand',
  className = '',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${TONE_MAP[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
