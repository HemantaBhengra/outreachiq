import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: StatCardProps) {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white px-4 py-4 transition-colors duration-150 hover:border-slate-300">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-[#64748B]">{title}</p>
        <Icon className="h-4 w-4 shrink-0 text-[#64748B]" />
      </div>

      <div className="mt-2.5">
        <p className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
          {value}
        </p>
        {subtitle ? (
          <p className="mt-1 truncate text-xs text-[#64748B]">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}
