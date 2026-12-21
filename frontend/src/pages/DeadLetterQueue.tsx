import { AlertOctagon, RefreshCw, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { DataTable } from '../components/common/DataTable';
import type { DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { useDeadLetters, useRecoverDeadLetter } from '../hooks/useEmailJobs';
import type { DeadLetterRecord } from '../services/emailJobService';
import { useToast } from '../hooks/useToast';
import { formatRelativeDate } from '../utils/formatters';

export function DeadLetterQueue() {
  const { data = [], isLoading, isError, error, refetch, isFetching } = useDeadLetters();
  const recoverJob = useRecoverDeadLetter();
  const { showToast } = useToast();
  const [recoveringId, setRecoveringId] = useState<string | null>(null);

  async function recover(id: string) {
    setRecoveringId(id);
    try {
      await recoverJob.mutateAsync(id);
      showToast('Dead letter was requeued.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not recover job.', 'error');
    } finally {
      setRecoveringId(null);
    }
  }

  const columns: DataTableColumn<DeadLetterRecord>[] = [
    { key: 'job', header: 'Job', render: (job) => <div><code className="text-xs text-[#111827]">{job.originalJobId ?? job.id}</code><p className="mt-0.5 text-xs text-[#64748B]">{job.recipientEmail}</p></div> },
    { key: 'campaign', header: 'Campaign', render: (job) => <span className="text-sm text-[#334155]">{job.campaignName}</span> },
    { key: 'attempts', header: 'Attempts', align: 'right', render: (job) => <span className="text-xs tabular-nums text-[#64748B]">{job.attempts}</span> },
    { key: 'failed', header: 'Failed', render: (job) => <span className="text-xs text-[#64748B]">{formatRelativeDate(job.failedAt)}</span> },
    { key: 'error', header: 'Last error', render: (job) => <span title={job.errorMessage} className="block max-w-xs truncate text-xs text-[#DC2626]">{job.errorMessage}</span> },
    { key: 'action', header: '', align: 'right', render: (job) => <Button size="sm" variant="secondary" isLoading={recoveringId === job.id} leftIcon={<RotateCw className="h-3 w-3" />} onClick={() => void recover(job.id)}>Recover</Button> },
  ];

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-xl font-semibold text-[#111827]">Dead letter queue</h1><p className="mt-1 text-xs text-[#64748B]">Review exhausted deliveries and requeue jobs after addressing their failure cause.</p></div><Button size="sm" variant="secondary" onClick={() => void refetch()} isLoading={isFetching} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button></div>
    <Card>{isLoading ? <p className="p-5 text-sm text-[#64748B]">Loading dead letters…</p> : isError ? <div className="p-5"><ErrorState message={error instanceof Error ? error.message : 'Could not load dead letters.'} onRetry={() => void refetch()} /></div> : data.length ? <DataTable columns={columns} data={data} getRowKey={(job) => job.id} minWidthClass="min-w-[800px]" /> : <div className="p-5"><EmptyState icon={AlertOctagon} title="Dead letter queue is empty" description="Jobs that exhaust their retry attempts will be listed here." /></div>}</Card>
    <p className="text-xs text-[#64748B]">Recovery requeues the saved payload and removes the DLQ item after enqueue succeeds. Check the job’s failure reason before retrying.</p>
  </div>;
}
