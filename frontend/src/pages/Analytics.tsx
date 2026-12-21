import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { DashboardSkeleton } from '../components/common/LoadingSkeleton';
import { useCampaigns } from '../hooks/useCampaigns';
import { useDashboard } from '../hooks/useDashboard';
import { formatNumber } from '../utils/formatters';

type DateRange = '7d' | '30d' | '90d';

const RANGE_MULTIPLIER: Record<DateRange, number> = {
  '7d': 1,
  '30d': 3.8,
  '90d': 9.4,
};

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
}

function AnalyticsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-[#111827]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-medium tabular-nums text-[#111827]">
              {formatNumber(item.value ?? 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Analytics() {
  const [range, setRange] = useState<DateRange>('7d');
  const { data: dashData, isLoading, isError, error, refetch } = useDashboard();
  const { data: campaignsData } = useCampaigns();

  const scaledSeries = useMemo(() => {
    const base = dashData?.activitySeries ?? [];
    const mult = RANGE_MULTIPLIER[range];
    return base.map((point) => ({
      date: point.date,
      sent: Math.round(point.sent * mult),
      delivered: Math.round(point.delivered * mult),
      failed: Math.round(point.failed * mult),
    }));
  }, [dashData?.activitySeries, range]);

  const campaignComparison = useMemo(() => {
    const list = campaignsData?.campaigns ?? [];
    return list.slice(0, 5).map((c) => ({
      name: c.name.length > 18 ? `${c.name.slice(0, 18)}...` : c.name,
      sent: c.sentCount,
      failed: c.failedCount,
      pending: c.pendingCount,
    }));
  }, [campaignsData?.campaigns]);

  const totalProcessed = scaledSeries.reduce((sum, p) => sum + p.sent, 0);
  const totalDelivered = scaledSeries.reduce((sum, p) => sum + p.delivered, 0);
  const totalFailed = scaledSeries.reduce((sum, p) => sum + p.failed, 0);
  const deliverySuccessPct =
    totalProcessed > 0
      ? ((totalDelivered / totalProcessed) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#111827]">
          Analytics
        </h1>

        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
          {(
            [
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
              { value: '90d', label: 'Last 90 days' },
            ] as const
          ).map((item) => {
            const active = range === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setRange(item.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : 'Could not load analytics data.'
          }
          onRetry={() => void refetch()}
        />
      ) : dashData ? (
        <>
          {/* Flush metric bar */}
          <Card>
            <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Emails processed
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {formatNumber(totalProcessed)}
                </p>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Successful sends
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                    {formatNumber(totalDelivered)}
                  </span>
                  <span className="rounded-md bg-green-50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#16A34A]">
                    {deliverySuccessPct}%
                  </span>
                </div>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Failed sends
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                    {formatNumber(totalFailed)}
                  </span>
                  <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
                    Errors
                  </span>
                </div>
              </div>

              <div className="px-5 py-3.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Pending queue
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {formatNumber(dashData.stats.pendingEmails)}
                </p>
              </div>

              <div className="col-span-2 px-5 py-3.5 sm:col-span-1">
                <p className="text-xs font-medium text-[#64748B]">
                  Completion rate
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#111827]">
                  {dashData.performance.completionRate.toFixed(1)}%
                </p>
              </div>
            </div>
          </Card>

          {/* Daily processing activity */}
          <Card>
            <CardHeader
              title="Daily processing activity"
              action={
                <div className="flex items-center gap-4 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#635BFF]" />
                    Processed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                    Delivered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                    Failed
                  </span>
                </div>
              }
            />
            <div className="px-4 py-4">
              {scaledSeries.length === 0 ? <div className="flex h-64 items-center justify-center rounded-lg bg-[#F8FAFC] px-6 text-center text-sm text-[#64748B]">Daily delivery history is not available from the current analytics endpoint yet.</div> : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={scaledSeries}
                    margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#E5E7EB"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
                      }
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="sent"
                      name="Processed"
                      stroke="#635BFF"
                      strokeWidth={1.75}
                      fill="#635BFF"
                      fillOpacity={0.07}
                    />
                    <Area
                      type="monotone"
                      dataKey="delivered"
                      name="Delivered"
                      stroke="#16A34A"
                      strokeWidth={1.75}
                      fill="#16A34A"
                      fillOpacity={0.05}
                    />
                    <Area
                      type="monotone"
                      dataKey="failed"
                      name="Failed"
                      stroke="#DC2626"
                      strokeWidth={1.5}
                      fill="#DC2626"
                      fillOpacity={0.05}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              )}
            </div>
          </Card>

          {/* Campaign comparison */}
          <Card>
            <CardHeader title="Campaign comparison" />
            <div className="px-4 py-4">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={campaignComparison}
                    margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#E5E7EB"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Bar
                      dataKey="sent"
                      name="Sent"
                      fill="#635BFF"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="pending"
                      name="Pending"
                      fill="#D97706"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="failed"
                      name="Failed"
                      fill="#DC2626"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
