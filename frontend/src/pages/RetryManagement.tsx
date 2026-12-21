import { RefreshCw, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { DataTable } from '../components/common/DataTable';
import type { DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { StatusBadge } from '../components/common/StatusBadge';
import { useRetries, useRetryEmailJob } from '../hooks/useEmailJobs';
import type { EmailJobRecord } from '../services/emailJobService';
import { useToast } from '../hooks/useToast';

export function RetryManagement() {
  const { data = [], isLoading, isError, error, refetch, isFetching } = useRetries();
  const retryJob = useRetryEmailJob();
  const { showToast } = useToast();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  async function retry(id: string) {
    setRetryingId(id);
    try {
      await retryJob.mutateAsync(id);
      showToast('Job returned to the email queue.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not retry job.', 'error');
    } finally {
      setRetryingId(null);
    }
  }

  const columns: DataTableColumn<EmailJobRecord>[] = [
    { key: 'job', header: 'Job', render: (job) => <div><code className="text-xs text-[#111827]">{job.id}</code><p className="mt-0.5 text-xs text-[#64748B]">{job.recipientEmail}</p></div> },
    { key: 'campaign', header: 'Campaign', render: (job) => <span className="text-sm text-[#334155]">{job.campaignName}</span> },
    { key: 'state', header: 'State', render: (job) => <StatusBadge status={job.status === 'delayed' ? 'retrying' : 'failed'} /> },
    { key: 'attempts', header: 'Attempts', align: 'right', render: (job) => <span className="text-xs tabular-nums text-[#64748B]">{job.attempts} / {job.maxAttempts}</span> },
    { key: 'error', header: 'Last error', render: (job) => <span title={job.errorMessage ?? ''} className="block max-w-xs truncate text-xs text-[#DC2626]">{job.errorMessage || 'Retry scheduled'}</span> },
    { key: 'action', header: '', align: 'right', render: (job) => <Button size="sm" variant="secondary" disabled={job.status !== 'failed'} isLoading={retryingId === job.id} leftIcon={<RotateCw className="h-3 w-3" />} onClick={() => void retry(job.id)}>Retry</Button> },
  ];

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-xl font-semibold text-[#111827]">Retry management</h1><p className="mt-1 text-xs text-[#64748B]">Inspect delayed and failed Bull jobs. Manual retry is available for failed jobs.</p></div><Button size="sm" variant="secondary" onClick={() => void refetch()} isLoading={isFetching} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button></div>
    <Card>{isLoading ? <p className="p-5 text-sm text-[#64748B]">Loading retries…</p> : isError ? <div className="p-5"><ErrorState message={error instanceof Error ? error.message : 'Could not load retries.'} onRetry={() => void refetch()} /></div> : data.length ? <DataTable columns={columns} data={data} getRowKey={(job) => job.id} minWidthClass="min-w-[760px]" /> : <div className="p-5"><EmptyState icon={RefreshCw} title="No failed or delayed jobs" description="Bull job retries will appear here when a delivery needs another attempt." /></div>}</Card>
  </div>;
}
