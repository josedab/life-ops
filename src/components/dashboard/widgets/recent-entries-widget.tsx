"use client";

import { format, parseISO } from "date-fns";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import {
  entriesForTracker,
  entriesInRange,
  getNumericEntryValue,
  getTrackerField,
  sortEntriesNewest,
} from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";
import { formatFieldValue } from "@/lib/utils";

export function RecentEntriesWidget({ widget }: { widget: DashboardWidget }) {
  const {
    entries,
    trackers,
    range: dashboardRange,
  } = useDashboardGrid();
  const filtered = sortEntriesNewest(
    widget.trackerId
      ? entriesForTracker(
          widget.trackerId,
          entries,
          widget.range ?? dashboardRange,
        )
      : entriesInRange(entries, widget.range ?? dashboardRange),
  ).slice(0, 6);

  if (!filtered.length) {
    return <EmptyWidget message="Recent entries will appear here." />;
  }

  return (
    <div className="h-full overflow-y-auto px-4">
      <div className="divide-y divide-[var(--line)]">
        {filtered.map((entry) => {
          const tracker = trackers.find((item) => item.id === entry.trackerId);
          if (!tracker) {
            return null;
          }
          const field = getTrackerField(tracker);
          const value = getNumericEntryValue(tracker, entry);
          return (
            <div key={entry.id} className="flex min-h-[3.8rem] items-center gap-3 py-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: tracker.color }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[var(--ink)]">
                  {tracker.name}
                </p>
                <p className="mt-0.5 truncate text-[0.68rem] text-[var(--ink-faint)]">
                  {entry.note || format(parseISO(entry.occurredAt), "EEE, d MMM · HH:mm")}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-[var(--ink-muted)]">
                {value === null
                  ? "Logged"
                  : tracker.kind === "checklist"
                    ? `${Math.round(value)}%`
                    : formatFieldValue(value, field)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
