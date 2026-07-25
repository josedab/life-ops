"use client";

import { format, parseISO } from "date-fns";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import { buildDailySeries } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";
import { formatCompactNumber } from "@/lib/utils";

export function HeatmapWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this heatmap." />;
  }
  const range = widget.range ?? (dashboardRange === "7d" ? "90d" : dashboardRange);
  const series = buildDailySeries(
    tracker,
    entries,
    range,
    widget.fieldId,
    tracker.kind === "checklist" ? "completion" : "count",
  ).slice(-98);
  const max = Math.max(...series.map((point) => point.value), 1);

  return (
    <div className="flex h-full flex-col p-5">
      <div
        className="grid min-h-0 flex-1 grid-flow-col grid-rows-7 gap-1.5"
        aria-label={`${tracker.name} completion heatmap`}
      >
        {series.map((point) => {
          const intensity = point.value > 0 ? 0.22 + (point.value / max) * 0.7 : 0;
          return (
            <span
              key={point.date}
              className="min-h-3 min-w-3 rounded-[0.22rem] border border-[color-mix(in_srgb,var(--ink)_7%,transparent)]"
              title={`${format(parseISO(point.date), "d MMM yyyy")}: ${point.value > 0 ? formatCompactNumber(point.value) : "No signal"}`}
              style={{
                backgroundColor:
                  point.value > 0
                    ? `color-mix(in srgb, ${tracker.color} ${Math.round(
                        intensity * 100,
                      )}%, var(--paper-raised))`
                    : "var(--paper-raised)",
              }}
            />
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4 text-[0.68rem] text-[var(--ink-faint)]">
        <span>{series.length} days</span>
        <span className="flex items-center gap-1.5">
          Less
          {[0.12, 0.3, 0.5, 0.75].map((opacity) => (
            <span
              key={opacity}
              className="size-3 rounded-[0.2rem]"
              style={{
                backgroundColor: `color-mix(in srgb, ${tracker.color} ${
                  opacity * 100
                }%, var(--paper-raised))`,
              }}
            />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
