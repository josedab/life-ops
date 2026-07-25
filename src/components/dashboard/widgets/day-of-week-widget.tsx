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
import { getDayOfWeekEffects, getTrackerField } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

/** Shows which weekdays run higher or lower for a tracker's average value. */
export function DayOfWeekWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this pattern." />;
  }
  const range = widget.range ?? dashboardRange;
  const fieldId = widget.fieldId ?? tracker.primaryFieldId;
  const field = getTrackerField(tracker, fieldId);
  const effects = getDayOfWeekEffects(tracker, entries, range, fieldId);

  if (!effects.some((effect) => effect.sampleSize > 0)) {
    return (
      <EmptyWidget
        message={`Log ${tracker.name.toLowerCase()} across more weekdays to reveal a pattern.`}
      />
    );
  }

  return (
    <ChartFrame
      summary={`${widget.title} compares ${tracker.name} averages across the week.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={effects} margin={{ top: 8, right: 10, bottom: 0, left: -12 }}>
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
            axisLine={false}
            tickLine={false}
            width={42}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
          />
          <Tooltip content={<ValueTooltip field={field} />} />
          <Bar dataKey="average" fill={tracker.color} radius={[5, 5, 1, 1]}>
            {effects.map((effect) => (
              <Cell
                key={effect.day}
                fill={tracker.color}
                fillOpacity={effect.sampleSize ? 0.78 : 0.25}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
