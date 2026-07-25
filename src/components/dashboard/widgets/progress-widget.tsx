"use client";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import {
  metricFromStats,
  useWidgetTracker,
} from "@/components/dashboard/widgets/widget-context";
import {
  evaluateGoal,
  getTrackerField,
  getTrackerStats,
} from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";
import { formatFieldValue, titleCase } from "@/lib/utils";

export function ProgressWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker with a goal." />;
  }
  const range = widget.range ?? dashboardRange;
  const stats = getTrackerStats(
    tracker,
    entries,
    range,
    widget.fieldId,
    widget.aggregation,
  );
  const field = getTrackerField(tracker, widget.fieldId);
  const goal = tracker.goal;
  const current =
    goal?.type === "frequency"
      ? stats.activeDays
      : goal?.direction === "between"
        ? stats.average
        : metricFromStats(stats, widget.aggregation ?? "sum");
  const target = goal?.target ?? Math.max(current, 1);
  const percent = goal
    ? goal.type === "frequency"
      ? Math.min(100, (stats.activeDays / target) * 100)
      : (evaluateGoal(goal, current).attainmentRatio ?? 0) * 100
    : 0;

  return (
    <div className="flex h-full flex-col justify-center px-5 py-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[2rem] font-semibold leading-none tracking-[-0.055em] text-[var(--ink)]">
            {goal?.type === "frequency"
              ? `${stats.activeDays}/${target}`
              : formatFieldValue(current, field)}
          </p>
          <p className="mt-2 text-xs text-[var(--ink-faint)]">
            {goal
              ? goal.type === "frequency"
                ? `${titleCase(goal.direction)} ${target} times per ${goal.period}`
                : `${titleCase(goal.direction)} ${formatFieldValue(target, field)} per ${goal.period}`
              : "No goal configured"}
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-[var(--ink-muted)]">
          {Math.round(percent)}%
        </span>
      </div>
      <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-[var(--paper-raised)]">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${percent}%`,
            backgroundColor: tracker.color,
          }}
        />
      </div>
    </div>
  );
}
