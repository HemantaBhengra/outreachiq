import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start justify-center rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-5 py-6">
      <div className="flex items-center gap-2 text-[#111827]">
        <Icon className="h-4 w-4 text-[#64748B]" />
        <h3 className="text-sm font-medium">{title}</h3>
      </div>
      <p className="mt-1 max-w-md text-xs text-[#64748B]">{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
