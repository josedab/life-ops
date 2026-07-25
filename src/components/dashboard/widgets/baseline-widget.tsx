"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import {
  dateKey,
  getPersonalBaseline,
  getRangeWindow,
  getTrackerField,
  getTrackerStats,
} from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";
import { formatFieldValue } from "@/lib/utils";

/**
 * Compares the widget's current-range value against a trailing 28-day
 * personal baseline (median and interquartile range) for the same tracker.
 */
export function BaselineWidget({ widget }: { widget: DashboardWidget }) {
  const { entries, range: dashboardRange } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a tracker for this baseline." />;
  }
  const range = widget.range ?? dashboardRange;
  const fieldId = widget.fieldId ?? tracker.primaryFieldId;
  const field = getTrackerField(tracker, fieldId);
  const now = new Date();
  const window = getRangeWindow(range, now) ?? {
    start: dateKey(now),
    end: dateKey(now),
  };
  const baseline = getPersonalBaseline(tracker, entries, fieldId, window.start);
  const stats = getTrackerStats(tracker, entries, range, fieldId, "average", now);

  if (!baseline || !stats.activeDays) {
    return (
      <EmptyWidget
        message={`Log ${tracker.name.toLowerCase()} for a few more weeks to build a personal baseline.`}
      />
    );
  }

  const current = stats.average;
  const status =
    current > baseline.q3
      ? "above the typical range"
      : current < baseline.q1
        ? "below the typical range"
        : "within the typical range";
  const deltaPercent = baseline.median
    ? ((current - baseline.median) / Math.abs(baseline.median)) * 100
    : null;

  return (
    <div className="flex h-full flex-col justify-center gap-3 px-5 py-4">
      <div>
        <p className="font-mono text-[clamp(1.7rem,3vw,2.4rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--ink)]">
          {formatFieldValue(current, field)}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-faint)]">
          {deltaPercent === null ? (
            <Minus className="size-3.5" aria-hidden="true" />
          ) : deltaPercent >= 0 ? (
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
          {status}
        </p>
      </div>
      <div className="rounded-xl border border-[var(--line)] bg-[var(--paper-raised)] p-3 text-xs leading-5 text-[var(--ink-faint)]">
        Typical range {formatFieldValue(baseline.q1, field)} to{" "}
        {formatFieldValue(baseline.q3, field)} · median{" "}
        {formatFieldValue(baseline.median, field)} across {baseline.sampleSize}{" "}
        days.
      </div>
    </div>
  );
}
