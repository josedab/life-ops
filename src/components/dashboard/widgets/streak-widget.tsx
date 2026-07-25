"use client";

import { Flame } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import { buildDailySeries, getTrackerStats } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function StreakWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this streak." />;
  }
  const stats = getTrackerStats(
    tracker,
    entries,
    widget.range ?? dashboardRange,
    widget.fieldId,
  );
  const lastSeven = buildDailySeries(
    tracker,
    entries,
    "7d",
    widget.fieldId,
    tracker.kind === "checklist" ? "completion" : "count",
  );

  return (
    <div className="flex h-full items-center justify-between gap-4 px-5 py-4">
      <div>
        <div className="flex items-center gap-2">
          <Flame
            className="size-5"
            style={{ color: tracker.color }}
            aria-hidden="true"
          />
          <p className="font-mono text-[2.35rem] font-semibold leading-none tracking-[-0.06em] text-[var(--ink)]">
            {stats.currentStreak}
          </p>
        </div>
        <p className="mt-2 text-xs text-[var(--ink-faint)]">
          days current · best {stats.bestStreak}
        </p>
      </div>
      <div className="flex items-end gap-1.5" aria-label="Last seven days">
        {lastSeven.map((point) => (
          <span
            key={point.date}
            title={`${point.label}: ${point.value > 0 ? "logged" : "not logged"}`}
            className="h-10 w-2.5 rounded-full"
            style={{
              backgroundColor:
                point.value > 0
                  ? tracker.color
                  : "var(--paper-raised)",
              opacity: point.value > 0 ? 0.45 + point.value * 0.08 : 1,
            }}
          />
        ))}
      </div>
    </div>
  );
}
