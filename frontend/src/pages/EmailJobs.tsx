import { Activity, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { DataTable } from '../components/common/DataTable';
import type { DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { StatusBadge } from '../components/common/StatusBadge';
import { useEmailJobs } from '../hooks/useEmailJobs';
import type { EmailJobRecord } from '../services/emailJobService';
import { formatRelativeDate } from '../utils/formatters';

export function EmailJobs() {
  const { data = [], isLoading, isError, error, refetch, isFetching } = useEmailJobs();
  const columns: DataTableColumn<EmailJobRecord>[] = [
    { key: 'job', header: 'Job', render: (job) => <div><code className="text-xs text-[#111827]">{job.id}</code><p className="mt-0.5 text-xs text-[#64748B]">{job.recipientEmail}</p></div> },
    { key: 'campaign', header: 'Campaign', render: (job) => <span className="text-sm text-[#334155]">{job.campaignName}</span> },
    { key: 'status', header: 'State', render: (job) => <StatusBadge status={job.status === 'waiting' ? 'pending' : job.status === 'active' ? 'processing' : job.status === 'delayed' ? 'retrying' : job.status} /> },
    { key: 'attempts', header: 'Attempts', align: 'right', render: (job) => <span className="text-xs tabular-nums text-[#64748B]">{job.attempts} / {job.maxAttempts}</span> },
    { key: 'created', header: 'Created', align: 'right', render: (job) => <span className="text-xs text-[#64748B]">{formatRelativeDate(job.createdAt)}</span> },
  ];

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-xl font-semibold text-[#111827]">Email jobs</h1><p className="mt-1 text-xs text-[#64748B]">Live Bull queue status for campaigns in your account.</p></div><Button size="sm" variant="secondary" onClick={() => void refetch()} isLoading={isFetching} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button></div>
    <Card>{isLoading ? <p className="p-5 text-sm text-[#64748B]">Loading queue…</p> : isError ? <div className="p-5"><ErrorState message={error instanceof Error ? error.message : 'Could not load queue jobs.'} onRetry={() => void refetch()} /></div> : data.length ? <DataTable columns={columns} data={data} getRowKey={(job) => job.id} minWidthClass="min-w-[650px]" /> : <div className="p-5"><EmptyState icon={Activity} title="No queued email jobs" description="Launch a campaign with consented recipients to create email jobs." /></div>}</Card>
    <p className="text-xs text-[#64748B]">Failed retries appear on <Link to="/retry-management" className="font-medium text-[#635BFF]">Retry management</Link>; exhausted failures appear in the <Link to="/dead-letter-queue" className="font-medium text-[#635BFF]">dead letter queue</Link>.</p>
  </div>;
}
