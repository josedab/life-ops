"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { ChartFrame, EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { ValueTooltip } from "@/components/dashboard/widgets/tooltips";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import { buildDailySeries, getTrackerField } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function BarsWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this chart." />;
  }
  const series = buildDailySeries(
    tracker,
    entries,
    widget.range ?? dashboardRange,
    widget.fieldId,
    widget.aggregation ?? "sum",
  );
  const field = getTrackerField(tracker, widget.fieldId);

  return (
    <ChartFrame
      summary={`${widget.title} compares daily values for ${tracker.name}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 10, bottom: 0, left: -12 }}>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            minTickGap={22}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={42}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <Tooltip content={<ValueTooltip field={field} />} />
          <Bar dataKey="value" fill={tracker.color} radius={[5, 5, 1, 1]}>
            {series.map((point) => (
              <Cell
                key={point.date}
                fill={tracker.color}
                fillOpacity={point.complete ? 0.78 : 0.35}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
