"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { ChartFrame, EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { SimpleTooltip } from "@/components/dashboard/widgets/tooltips";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import { buildDistribution } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function DistributionWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this distribution." />;
  }
  const data = buildDistribution(
    tracker,
    entries,
    widget.range ?? dashboardRange,
    widget.fieldId,
  );

  if (!data.length) {
    return <EmptyWidget message="More entries are needed for a distribution." />;
  }

  return (
    <ChartFrame summary={`${widget.title} groups values into ${data.length} buckets.`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            width={38}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <Tooltip content={<SimpleTooltip />} />
          <Bar dataKey="value" fill={tracker.color} radius={[5, 5, 1, 1]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
