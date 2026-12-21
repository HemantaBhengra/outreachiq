import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FailedJobSummaryItem } from '../../types/dashboard';
import { formatRelativeDate } from '../../utils/formatters';
import { Card, CardHeader } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { StatusBadge } from '../common/StatusBadge';

interface FailedJobsSummaryProps {
  jobs: FailedJobSummaryItem[];
}

export function FailedJobsSummary({ jobs }: FailedJobsSummaryProps) {
  return (
    <Card>
      <CardHeader
        title="Failed jobs"
        action={
          <div className="flex items-center gap-3">
            <Link
              to="/retry-management"
              className="text-xs font-medium text-[#64748B] transition-colors hover:text-[#111827]"
            >
              Retries
            </Link>
            <Link
              to="/dead-letter-queue"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] transition-colors hover:text-[#5249F5]"
            >
              DLQ
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      {jobs.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={CheckCircle2}
            title="No failed jobs"
            description="Failed and exhausted deliveries will appear here if a job needs attention."
          />
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB]">
          {jobs.map((job) => (
            <li
              key={job.id}
              className="space-y-1.5 px-5 py-3.5 transition-colors duration-150 hover:bg-[#F8FAFC]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#111827]">
                    {job.jobId}
                  </code>
                  <span className="text-xs font-medium text-[#111827]">
                    {job.recipientEmail}
                  </span>
                </div>
                <StatusBadge
                  status={job.inDeadLetterQueue ? 'dlq' : 'retrying'}
                />
              </div>

              <p className="text-xs text-[#DC2626]">{job.errorMessage}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span>{job.campaignName}</span>
                <span className="tabular-nums">
                  {job.attempts} of {job.maxAttempts} attempts &middot;{' '}
                  {formatRelativeDate(job.failedAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
