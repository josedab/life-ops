"use client";

import { ShieldAlert } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { detectDataQualityIssues } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

/**
 * Surfaces duplicate, out-of-range, future-dated, or stale entries so they
 * can be corrected before they distort other widgets. Filters to the
 * widget's tracker when one is set, otherwise reviews the whole dashboard.
 */
export function DataQualityWidget({ widget }: { widget: DashboardWidget }) {
  const { trackers, entries } = useDashboardGrid();
  const issues = detectDataQualityIssues(trackers, entries).filter(
    (issue) => !widget.trackerId || issue.trackerId === widget.trackerId,
  );

  if (!issues.length) {
    return (
      <EmptyWidget message="No data-quality issues detected in the current data." />
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3">
      <div className="divide-y divide-[var(--line)]">
        {issues.slice(0, 6).map((issue, index) => {
          const tracker = trackers.find((item) => item.id === issue.trackerId);
          return (
            <div
              key={`${issue.kind}-${issue.trackerId}-${index}`}
              className="flex items-start gap-3 py-2.5"
            >
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-[var(--warning)]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--ink)]">
                  {tracker?.name ?? "Unknown tracker"}
                </p>
                <p className="mt-0.5 text-[0.68rem] leading-4 text-[var(--ink-faint)]">
                  {issue.message}
                  {issue.entryIds.length
                    ? ` · ${issue.entryIds.length} ${issue.entryIds.length === 1 ? "entry" : "entries"}`
                    : ""}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
