import { useLeads } from '../../hooks/useLeads';
import type { CampaignRecord } from '../../types/campaign';
import { formatNumber, formatRelativeDate } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';

interface CampaignDetailsModalProps {
  campaign: CampaignRecord | null;
  onClose: () => void;
}

export function CampaignDetailsModal({
  campaign,
  onClose,
}: CampaignDetailsModalProps) {
  const { data: leadsData } = useLeads();

  if (!campaign) return null;

  const progress =
    campaign.totalRecipients > 0
      ? Math.round((campaign.sentCount / campaign.totalRecipients) * 100)
      : 0;

  const assignedLeads = (leadsData?.leads ?? []).filter(
    (l) => l.campaignId === campaign.id
  );

  return (
    <Modal
      isOpen={Boolean(campaign)}
      onClose={onClose}
      title={campaign.name}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={campaign.status} />
          <span className="text-xs text-[#64748B]">
            Updated {formatRelativeDate(campaign.updatedAt)}
          </span>
        </div>

        {/* Delivery metrics flush bar */}
        <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]">
          <div className="px-3.5 py-2.5">
            <p className="text-[11px] text-[#64748B]">Delivered</p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-[#16A34A]">
              {formatNumber(campaign.sentCount)}
            </p>
          </div>
          <div className="px-3.5 py-2.5">
            <p className="text-[11px] text-[#64748B]">Pending</p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-[#D97706]">
              {formatNumber(campaign.pendingCount)}
            </p>
          </div>
          <div className="px-3.5 py-2.5">
            <p className="text-[11px] text-[#64748B]">Failed</p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-[#DC2626]">
              {formatNumber(campaign.failedCount)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#111827]">
              Delivery progress
            </span>
            <span className="tabular-nums text-[#64748B]">{progress}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>

        <div className="rounded-lg border border-[#E5E7EB] p-3.5 text-xs">
          <p className="text-[#64748B]">Subject</p>
          <p className="mt-0.5 font-medium text-[#111827]">
            {campaign.subject}
          </p>
          <p className="mt-3 text-[#64748B]">Body</p>
          <pre className="mt-1 whitespace-pre-wrap font-sans leading-relaxed text-[#111827]">
            {campaign.body}
          </pre>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-[#111827]">
            Assigned recipients ({assignedLeads.length})
          </p>
          {assignedLeads.length === 0 ? (
            <p className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#64748B]">
              No individual lead records linked in this view.
            </p>
          ) : (
            <div className="max-h-36 overflow-y-auto rounded-lg border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
              {assignedLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center justify-between px-3.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#111827]">
                      {lead.name}
                    </p>
                    <p className="truncate text-[11px] text-[#64748B]">
                      {lead.email}
                    </p>
                  </div>
                  <StatusBadge status={lead.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
