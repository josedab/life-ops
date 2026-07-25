"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import {
  inferStatAggregation,
  metricFromStats,
  useWidgetTracker,
} from "@/components/dashboard/widgets/widget-context";
import {
  buildDailySeries,
  getTrackerField,
  getTrackerStats,
} from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";
import { formatCompactNumber, formatFieldValue } from "@/lib/utils";

export function StatWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this statistic." />;
  }
  const range = widget.range ?? dashboardRange;
  const aggregation = widget.aggregation ?? inferStatAggregation(tracker);
  const stats = getTrackerStats(
    tracker,
    entries,
    range,
    widget.fieldId,
    aggregation,
  );
  const field = getTrackerField(tracker, widget.fieldId);
  const value = metricFromStats(stats, aggregation);
  const series = buildDailySeries(
    tracker,
    entries,
    range,
    widget.fieldId,
    aggregation === "latest" ? "average" : aggregation,
  ).slice(-24);
  const trend = stats.trendPercent;

  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_7rem] items-center gap-2 px-5 py-4">
      <div className="min-w-0">
        <p className="font-mono text-[clamp(1.7rem,3vw,2.6rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--ink)]">
          {aggregation === "count"
            ? formatCompactNumber(value)
            : aggregation === "completion"
              ? `${Math.round(value)}%`
              : formatFieldValue(value, field)}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-faint)]">
          {trend === null ? (
            <Minus className="size-3.5" aria-hidden="true" />
          ) : trend >= 0 ? (
            <ArrowUpRight
              className="size-3.5 text-[var(--success)]"
              aria-hidden="true"
            />
          ) : (
            <ArrowDownRight
              className="size-3.5 text-[var(--warning)]"
              aria-hidden="true"
            />
          )}
          {trend === null
            ? "Building a baseline"
            : `${Math.abs(trend).toFixed(0)}% vs earlier in range`}
        </p>
      </div>
      <div className="h-16 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series}>
            <Area
              type="monotone"
              dataKey="value"
              stroke={tracker.color}
              strokeWidth={2}
              fill={tracker.color}
              fillOpacity={0.12}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
