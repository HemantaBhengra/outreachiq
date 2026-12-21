import {
  Eye,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CampaignDetailsModal } from '../components/campaigns/CampaignDetailsModal';
import { CampaignWizardModal } from '../components/campaigns/CampaignWizardModal';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable } from '../components/common/DataTable';
import type { DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  useCampaigns,
  useDeleteCampaign,
  useLaunchCampaign,
  useUpdateCampaign,
} from '../hooks/useCampaigns';
import { useToast } from '../hooks/useToast';
import type { CampaignRecord } from '../types/campaign';
import type { CampaignStatus } from '../types/dashboard';
import { formatNumber, formatRelativeDate } from '../utils/formatters';

const STATUS_FILTERS: Array<{ value: 'all' | CampaignStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'queued', label: 'Queued' },
  { value: 'processing', label: 'Processing' },
  { value: 'draft', label: 'Draft' },
  { value: 'failed', label: 'Failed' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export function Campaigns() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, isLoading, isError, error, refetch } = useCampaigns();
  const updateCampaign = useUpdateCampaign();
  const deleteCampaign = useDeleteCampaign();
  const launchCampaign = useLaunchCampaign();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>(
    'all'
  );
  const [wizardOpen, setWizardOpen] = useState(() => searchParams.get('create') === '1');
  const [editingCampaign, setEditingCampaign] =
    useState<CampaignRecord | null>(null);
  const [viewingCampaign, setViewingCampaign] =
    useState<CampaignRecord | null>(null);
  const [deletingCampaign, setDeletingCampaign] =
    useState<CampaignRecord | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const campaigns = useMemo(() => data?.campaigns ?? [], [data?.campaigns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      const matchesStatus =
        statusFilter === 'all' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [campaigns, search, statusFilter]);

  async function handleTogglePause(campaign: CampaignRecord) {
    const shouldPause = ['active', 'queued', 'processing'].includes(campaign.status);
    const nextStatus: CampaignStatus = shouldPause ? 'paused' : 'active';
    try {
      await updateCampaign.mutateAsync({
        id: campaign.id,
        dto: { status: nextStatus },
      });
      showToast(
        shouldPause ? 'Campaign paused.' : 'Campaign resumed.'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update status.',
        'error'
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deletingCampaign) return;
    try {
      await deleteCampaign.mutateAsync(deletingCampaign.id);
      showToast('Campaign deleted.');
      setDeletingCampaign(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete campaign.',
        'error'
      );
    }
  }

  async function handleLaunch(campaign: CampaignRecord) {
    try {
      const result = await launchCampaign.mutateAsync(campaign.id);
      showToast(`Queued ${result.enqueuedCount} of ${result.totalRecipients} eligible recipients.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not launch campaign.', 'error');
    }
  }

  const columns: DataTableColumn<CampaignRecord>[] = [
    {
      key: 'name',
      header: 'Campaign',
      render: (campaign) => (
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setViewingCampaign(campaign)}
            className="truncate text-left font-medium text-[#111827] hover:text-[#635BFF]"
          >
            {campaign.name}
          </button>
          <p className="mt-0.5 max-w-xs truncate text-xs text-[#64748B]">
            {campaign.subject}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (campaign) => <StatusBadge status={campaign.status} />,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (campaign) => {
        const progress =
          campaign.totalRecipients > 0
            ? Math.round((campaign.sentCount / campaign.totalRecipients) * 100)
            : 0;
        return (
          <div className="flex items-center gap-2.5">
            <ProgressBar value={progress} className="w-20" />
            <span className="text-xs font-medium tabular-nums text-[#64748B]">
              {progress}%
            </span>
          </div>
        );
      },
    },
    {
      key: 'recipients',
      header: 'Sent / Failed',
      align: 'right',
      render: (campaign) => (
        <span className="text-xs tabular-nums text-[#64748B]">
          <span className="font-medium text-[#111827]">
            {formatNumber(campaign.sentCount)}
          </span>{' '}
          / {formatNumber(campaign.totalRecipients)}
          {campaign.failedCount > 0 ? (
            <span className="ml-1.5 text-[#DC2626]">
              ({campaign.failedCount} failed)
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      align: 'right',
      render: (campaign) => (
        <span className="text-xs text-[#64748B]">
          {formatRelativeDate(campaign.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (campaign) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setViewingCampaign(campaign)}
            className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827]"
            title="View details"
            aria-label={`View ${campaign.name}`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {(['active', 'queued', 'processing', 'paused'].includes(campaign.status)) ? (
            <button
              type="button"
              onClick={() => void handleTogglePause(campaign)}
              className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827]"
              title={campaign.status === 'paused' ? 'Resume' : 'Pause'}
              aria-label={
                campaign.status === 'paused' ? `Resume ${campaign.name}` : `Pause ${campaign.name}`
              }
            >
              {campaign.status === 'paused' ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}
          {(campaign.status === 'draft' || campaign.status === 'failed') ? (
            <button
              type="button"
              onClick={() => void handleLaunch(campaign)}
              disabled={launchCampaign.isPending}
              className="rounded-md p-1.5 text-[#635BFF] transition-colors hover:bg-[#635BFF]/10 disabled:opacity-50"
              title="Launch campaign"
              aria-label={`Launch ${campaign.name}`}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setEditingCampaign(campaign);
              setWizardOpen(true);
            }}
            className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827]"
            title="Edit"
            aria-label={`Edit ${campaign.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingCampaign(campaign)}
            className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#DC2626]"
            title="Delete"
            aria-label={`Delete ${campaign.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const activeCount = campaigns.filter((c) => ['active', 'queued', 'processing'].includes(c.status)).length;
  const completedCount = campaigns.filter(
    (c) => c.status === 'completed'
  ).length;
  const draftCount = campaigns.filter((c) => c.status === 'draft').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#111827]">
          Campaigns
        </h1>

        <Button
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setEditingCampaign(null);
            setWizardOpen(true);
          }}
        >
          Create campaign
        </Button>
      </div>

      {/* Flush summary bar */}
      <Card>
        <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3">
            <p className="text-xs font-medium text-[#64748B]">Total</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#111827]">
              {campaigns.length}
            </p>
          </div>
          <div className="px-5 py-3">
            <p className="text-xs font-medium text-[#64748B]">Active</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#111827]">
              {activeCount}
            </p>
          </div>
          <div className="px-5 py-3">
            <p className="text-xs font-medium text-[#64748B]">Completed</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#111827]">
              {completedCount}
            </p>
          </div>
          <div className="px-5 py-3">
            <p className="text-xs font-medium text-[#64748B]">Drafts</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#111827]">
              {draftCount}
            </p>
          </div>
        </div>
      </Card>

      {/* Filters & Table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaigns..."
              className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] pr-2.5 pl-8 text-xs text-[#111827] placeholder:text-[#64748B] focus:border-[#635BFF] focus:bg-white focus:ring-2 focus:ring-[#635BFF]/15 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-5 animate-pulse">
            <div className="h-10 rounded bg-[#F1F5F9]" />
            <div className="h-10 rounded bg-[#F1F5F9]" />
            <div className="h-10 rounded bg-[#F1F5F9]" />
          </div>
        ) : isError ? (
          <div className="p-5">
            <ErrorState
              message={
                error instanceof Error
                  ? error.message
                  : 'Could not load campaigns.'
              }
              onRetry={() => void refetch()}
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Send}
              title={
                campaigns.length === 0
                  ? 'Create your first campaign'
                  : 'No matching campaigns'
              }
              description={
                campaigns.length === 0
                  ? 'Set up a subject, write your message, and select recipients to start sending.'
                  : 'Try adjusting your search or status filter.'
              }
              action={
                campaigns.length === 0 ? (
                  <Button
                    size="sm"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingCampaign(null);
                      setWizardOpen(true);
                    }}
                  >
                    Create campaign
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            getRowKey={(c) => c.id}
            minWidthClass="min-w-[700px]"
          />
        )}
      </Card>

      <CampaignWizardModal
        isOpen={wizardOpen}
        onClose={() => {
          setWizardOpen(false);
          setEditingCampaign(null);
        }}
        editingCampaign={editingCampaign}
      />

      <CampaignDetailsModal
        campaign={viewingCampaign}
        onClose={() => setViewingCampaign(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingCampaign)}
        onClose={() => setDeletingCampaign(null)}
        onConfirm={handleConfirmDelete}
        title="Delete campaign?"
        message={`"${deletingCampaign?.name ?? ''}" will be permanently removed.`}
        confirmLabel="Delete campaign"
        variant="danger"
        isLoading={deleteCampaign.isPending}
      />
    </div>
  );
}
