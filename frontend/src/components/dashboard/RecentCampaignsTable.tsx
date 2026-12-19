import { ArrowRight, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RecentCampaign } from '../../types/dashboard';
import { formatNumber, formatRelativeDate } from '../../utils/formatters';
import { Card, CardHeader } from '../common/Card';
import { DataTable } from '../common/DataTable';
import type { DataTableColumn } from '../common/DataTable';
import { EmptyState } from '../common/EmptyState';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';

interface RecentCampaignsTableProps {
  campaigns: RecentCampaign[];
}

const CAMPAIGN_COLUMNS: DataTableColumn<RecentCampaign>[] = [
  {
    key: 'name',
    header: 'Campaign',
    render: (campaign) => (
      <div className="min-w-0">
        <p className="truncate font-medium text-[#111827]">{campaign.name}</p>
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
    header: 'Recipients',
    align: 'right',
    render: (campaign) => (
      <span className="text-xs tabular-nums text-[#64748B]">
        <span className="font-medium text-[#111827]">
          {formatNumber(campaign.sentCount)}
        </span>{' '}
        / {formatNumber(campaign.totalRecipients)}
      </span>
    ),
  },
  {
    key: 'updatedAt',
    header: 'Updated',
    align: 'right',
    render: (campaign) => (
      <span className="text-xs text-[#64748B]">
        {formatRelativeDate(campaign.updatedAt)}
      </span>
    ),
  },
];

export function RecentCampaignsTable({ campaigns }: RecentCampaignsTableProps) {
  return (
    <Card>
      <CardHeader
        title="Recent campaigns"
        action={
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] transition-colors hover:text-[#5249F5]"
          >
            All campaigns
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {campaigns.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={Send}
            title="No campaigns yet"
            description="Create a campaign to queue and track outbound emails."
          />
        </div>
      ) : (
        <DataTable
          columns={CAMPAIGN_COLUMNS}
          data={campaigns}
          getRowKey={(campaign) => campaign.id}
        />
      )}
    </Card>
  );
}
