"use client";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { getTrackerStats } from "@/lib/analytics";
import type { Aggregation, DashboardWidget, Tracker } from "@/lib/domain";

/** Resolves the tracker a widget currently points at, if any. */
export function useWidgetTracker(widget: DashboardWidget): Tracker | undefined {
  const { trackers } = useDashboardGrid();
  return trackers.find((tracker) => tracker.id === widget.trackerId);
}

/** Default aggregation used when a widget does not specify one explicitly. */
export function inferStatAggregation(tracker: Tracker): Aggregation {
  if (tracker.kind === "rating") {
    return "average";
  }
  if (tracker.kind === "habit" || tracker.kind === "checklist") {
    return "completion";
  }
  return "sum";
}

export function metricFromStats(
  stats: ReturnType<typeof getTrackerStats>,
  aggregation: Aggregation,
): number {
  switch (aggregation) {
    case "average":
      return stats.average;
    case "count":
      return stats.activeDays;
    case "completion":
      return stats.completionRate;
    case "latest":
      return stats.latest;
    case "sum":
      return stats.total;
  }
}
