import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivitySeriesPoint } from '../../types/dashboard';
import { formatNumber } from '../../utils/formatters';
import { Card, CardHeader } from '../common/Card';

interface CampaignActivityChartProps {
  data: ActivitySeriesPoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-[#111827]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium tabular-nums text-[#111827]">
              {formatNumber(entry.value ?? 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CampaignActivityChart({ data }: CampaignActivityChartProps) {
  return (
    <Card>
      <CardHeader
        title="Campaign activity"
        action={
          <div className="flex items-center gap-4 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#635BFF]" />
              Sent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
              Delivered
            </span>
          </div>
        }
      />

      <div className="px-4 py-4">
        {data.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded-lg bg-[#F8FAFC] px-6 text-center text-sm text-[#64748B]">
            Daily delivery history is not available from the current analytics endpoint yet.
          </div>
        ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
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
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="sent"
                name="Sent"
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
            </AreaChart>
          </ResponsiveContainer>
        </div>
        )}
      </div>
    </Card>
  );
}
