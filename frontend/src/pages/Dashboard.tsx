import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { DashboardSkeleton } from '../components/common/LoadingSkeleton';
import { CampaignActivityChart } from '../components/dashboard/CampaignActivityChart';
import { CampaignOverview } from '../components/dashboard/CampaignOverview';
import { FailedJobsSummary } from '../components/dashboard/FailedJobsSummary';
import { RecentCampaignsTable } from '../components/dashboard/RecentCampaignsTable';
import { RecentEmailActivity } from '../components/dashboard/RecentEmailActivity';
import { useDashboard } from '../hooks/useDashboard';
import { formatNumber } from '../utils/formatters';

export function Dashboard() {
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const navigate = useNavigate();

  const totalQueue = data
    ? Math.max(
        data.stats.emailsSent +
          data.stats.pendingEmails +
          data.stats.failedEmails,
        1
      )
    : 1;

  const deliveredShare = data
    ? ((data.stats.deliveredEmails / Math.max(data.stats.emailsSent, 1)) * 100).toFixed(1)
    : '0.0';
  const failedShare = data
    ? ((data.stats.failedEmails / totalQueue) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#111827]">
          Dashboard
        </h1>

        <Button
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => navigate('/campaigns?create=1')}
        >
          Create campaign
        </Button>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : 'Could not load dashboard metrics.'
          }
          onRetry={() => void refetch()}
        />
      ) : data ? (
        <>
          {/* Primary email delivery & engagement bar */}
          <Card>
            <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Emails sent
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {formatNumber(data.stats.emailsSent)}
                </p>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">Delivered</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                    {formatNumber(data.stats.deliveredEmails)}
                  </span>
                  <span className="rounded-md bg-green-50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#16A34A]">
                    {deliveredShare}%
                  </span>
                </div>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">Open rate</p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {data.stats.openRate.toFixed(1)}%
                </p>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">Reply rate</p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {data.stats.replyRate.toFixed(1)}%
                </p>
              </div>

              <div className="col-span-2 px-5 py-3.5 sm:col-span-1">
                <p className="text-xs font-medium text-[#64748B]">
                  Failed emails
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                    {formatNumber(data.stats.failedEmails)}
                  </span>
                  <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#DC2626]">
                    {failedShare}%
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Campaign & queue summary bar */}
          <Card>
            <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Total campaigns
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
                    {formatNumber(data.stats.totalCampaigns)}
                  </span>
                  <span className="text-[11px] tabular-nums text-[#64748B]">
                    {data.stats.activeCampaigns} active
                  </span>
                </div>
              </div>

              <div className="px-5 py-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Completed campaigns
                </p>
                <p className="mt-1 text-lg font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
                  {formatNumber(data.stats.completedCampaigns)}
                </p>
              </div>

              <div className="px-5 py-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Total leads
                </p>
                <p className="mt-1 text-lg font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
                  {formatNumber(data.stats.totalLeads)}
                </p>
              </div>

              <div className="px-5 py-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Pending in queue
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-semibold tracking-[-0.02em] tabular-nums text-[#111827]">
                    {formatNumber(data.stats.pendingEmails)}
                  </span>
                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-[#D97706]">
                    Bull 4
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <CampaignActivityChart data={data.activitySeries} />

          <CampaignOverview performance={data.performance} />

          <RecentCampaignsTable campaigns={data.recentCampaigns} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
            <RecentEmailActivity items={data.recentActivity} />
            <FailedJobsSummary jobs={data.failedJobs} />
          </div>
        </>
      ) : null}
    </div>
  );
}
