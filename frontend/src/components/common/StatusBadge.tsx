import type { StatusVariant } from '../../types/common';

const STATUS_STYLES: Record<
  StatusVariant,
  { label: string; badge: string; dot: string }
> = {
  draft: {
    label: 'Draft',
    badge: 'bg-[#F1F5F9] text-[#64748B]',
    dot: 'bg-[#64748B]',
  },
  active: {
    label: 'Active',
    badge: 'bg-[#635BFF]/10 text-[#635BFF]',
    dot: 'bg-[#635BFF]',
  },
  queued: {
    label: 'Queued',
    badge: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-600',
  },
  paused: {
    label: 'Paused',
    badge: 'bg-amber-50 text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  completed: {
    label: 'Completed',
    badge: 'bg-green-50 text-[#16A34A]',
    dot: 'bg-[#16A34A]',
  },
  sent: {
    label: 'Sent',
    badge: 'bg-green-50 text-[#16A34A]',
    dot: 'bg-[#16A34A]',
  },
  pending: {
    label: 'Pending',
    badge: 'bg-amber-50 text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  processing: {
    label: 'Processing',
    badge: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-600',
  },
  failed: {
    label: 'Failed',
    badge: 'bg-red-50 text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  },
  retrying: {
    label: 'Retrying',
    badge: 'bg-amber-50 text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  dlq: {
    label: 'In DLQ',
    badge: 'bg-red-50 text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  },
};

interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const config = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${config.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {label ?? config.label}
    </span>
  );
}
