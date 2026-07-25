"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { ChartFrame, EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { ValueTooltip } from "@/components/dashboard/widgets/tooltips";
import {
  inferStatAggregation,
  useWidgetTracker,
} from "@/components/dashboard/widgets/widget-context";
import { buildDailySeries, getTrackerField } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function TrendWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this trend." />;
  }
  const range = widget.range ?? dashboardRange;
  const aggregation = widget.aggregation ?? inferStatAggregation(tracker);
  const series = buildDailySeries(
    tracker,
    entries,
    range,
    widget.fieldId,
    aggregation,
  );
  const field = getTrackerField(tracker, widget.fieldId);

  if (!series.some((point) => point.value > 0)) {
    return <EmptyWidget message={`Log ${tracker.name.toLowerCase()} to reveal its direction.`} />;
  }

  return (
    <ChartFrame
      summary={`${widget.title} shows ${series.length} daily values for ${tracker.name}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            minTickGap={28}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
            width={42}
          />
          <Tooltip content={<ValueTooltip field={field} />} />
          {widget.showGoal && tracker.goal?.type === "target" ? (
            <ReferenceLine
              y={tracker.goal.target}
              stroke="var(--ink-faint)"
              strokeDasharray="4 4"
              label={{
                value: "goal",
                fill: "var(--ink-faint)",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
          ) : null}
          <Line
            type="monotone"
            dataKey="value"
            stroke={tracker.color}
            strokeWidth={2.4}
            dot={false}
            activeDot={{ r: 5, fill: tracker.color }}
            animationDuration={450}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
