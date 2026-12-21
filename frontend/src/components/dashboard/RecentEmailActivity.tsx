import { ArrowRight, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EmailActivityItem } from '../../types/dashboard';
import { formatRelativeDate } from '../../utils/formatters';
import { Card, CardHeader } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { StatusBadge } from '../common/StatusBadge';

interface RecentEmailActivityProps {
  items: EmailActivityItem[];
}

export function RecentEmailActivity({ items }: RecentEmailActivityProps) {
  return (
    <Card>
      <CardHeader
        title="Email processing activity"
        action={
          <Link
            to="/email-jobs"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] transition-colors hover:text-[#5249F5]"
          >
            Email jobs
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {items.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={Mail}
            title="No email activity yet"
            description="Worker queue jobs will appear here once a campaign starts."
          />
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB]">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 px-5 py-3 transition-colors duration-150 hover:bg-[#F8FAFC]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#111827]">
                  {item.recipientName}{' '}
                  <span className="font-normal text-[#64748B]">
                    &lt;{item.recipientEmail}&gt;
                  </span>
                </p>
                <p className="mt-0.5 truncate text-xs text-[#64748B]">
                  {item.campaignName}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge status={item.status} />
                <span className="text-[11px] tabular-nums text-[#64748B]">
                  {formatRelativeDate(item.timestamp)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
