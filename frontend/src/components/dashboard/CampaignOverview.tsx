import type { CampaignPerformanceSummary } from '../../types/dashboard';
import { formatNumber } from '../../utils/formatters';
import { SPRING } from '../../utils/springEase';
import { Card, CardHeader } from '../common/Card';
import { ProgressBar } from '../common/ProgressBar';

interface CampaignOverviewProps {
  performance: CampaignPerformanceSummary;
}

export function CampaignOverview({ performance }: CampaignOverviewProps) {
  const total = Math.max(performance.totalQueued, 1);
  const sentPercent = (performance.sentCount / total) * 100;
  const pendingPercent = (performance.pendingCount / total) * 100;
  const failedPercent = (performance.failedCount / total) * 100;

  return (
    <Card>
      <CardHeader
        title="Campaign performance"
        action={
          <span className="text-xs font-medium tabular-nums text-[#64748B]">
            {formatNumber(performance.totalQueued)} queued
          </span>
        }
      />

      <div className="grid grid-cols-1 divide-y divide-[#E5E7EB] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-[#64748B]">Delivery rate</p>
            <span className="text-base font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
              {performance.deliveryRate.toFixed(1)}%
            </span>
          </div>
          <ProgressBar
            value={performance.deliveryRate}
            tone="success"
            className="mt-2.5"
          />
        </div>

        <div className="px-5 py-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-[#64748B]">
              Campaign completion
            </p>
            <span className="text-base font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
              {performance.completionRate.toFixed(1)}%
            </span>
          </div>
          <ProgressBar
            value={performance.completionRate}
            tone="brand"
            className="mt-2.5"
          />
        </div>

        <div className="px-5 py-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-[#64748B]">Failure rate</p>
            <span className="text-base font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
              {performance.bounceOrFailureRate.toFixed(1)}%
            </span>
          </div>
          <ProgressBar
            value={performance.bounceOrFailureRate * 4}
            tone="danger"
            className="mt-2.5"
          />
        </div>
      </div>

      <div className="border-t border-[#E5E7EB] px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#111827]">
            Queue distribution
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#64748B]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
              Sent {formatNumber(performance.sentCount)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#D97706]" />
              Pending {formatNumber(performance.pendingCount)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              Failed {formatNumber(performance.failedCount)}
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
          <div
            className="bg-[#16A34A]"
            style={{
              width: `${sentPercent}%`,
              transition: `width 420ms ${SPRING}`,
            }}
            title={`Sent: ${formatNumber(performance.sentCount)}`}
          />
          <div
            className="bg-[#D97706]"
            style={{
              width: `${pendingPercent}%`,
              transition: `width 420ms ${SPRING}`,
            }}
            title={`Pending: ${formatNumber(performance.pendingCount)}`}
          />
          <div
            className="bg-[#DC2626]"
            style={{
              width: `${failedPercent}%`,
              transition: `width 420ms ${SPRING}`,
            }}
            title={`Failed: ${formatNumber(performance.failedCount)}`}
          />
        </div>
      </div>
    </Card>
  );
}
