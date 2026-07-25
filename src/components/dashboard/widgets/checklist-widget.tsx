"use client";

import { Check, Circle } from "lucide-react";

import { useDashboardGrid } from "@/components/dashboard/dashboard-grid-context";
import { EmptyWidget } from "@/components/dashboard/widgets/chart-frame";
import { useWidgetTracker } from "@/components/dashboard/widgets/widget-context";
import { getTrackerField, sortEntriesNewest } from "@/lib/analytics";
import type { DashboardWidget } from "@/lib/domain";

export function ChecklistWidget({ widget }: { widget: DashboardWidget }) {
  const { entries } = useDashboardGrid();
  const tracker = useWidgetTracker(widget);
  if (!tracker) {
    return <EmptyWidget message="Choose a checklist tracker." />;
  }
  const field = getTrackerField(tracker, widget.fieldId);
  const latest = sortEntriesNewest(
    entries.filter((entry) => entry.trackerId === tracker.id),
  )[0];
  const selected = latest && Array.isArray(latest.values[field?.id ?? ""])
    ? (latest.values[field?.id ?? ""] as string[])
    : [];

  return (
    <div className="h-full overflow-y-auto px-5 py-3">
      <div className="space-y-1">
        {field?.options?.map((option) => {
          const complete = selected.includes(option);
          return (
            <div
              key={option}
              className="flex min-h-10 items-center gap-3 rounded-lg px-2"
            >
              <span
                className="grid size-6 place-items-center rounded-full border"
                style={{
                  borderColor: complete ? tracker.color : "var(--line-strong)",
                  backgroundColor: complete ? tracker.color : "transparent",
                  color: complete ? "white" : "var(--ink-faint)",
                }}
              >
                {complete ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Circle className="size-3" aria-hidden="true" />
                )}
              </span>
              <span className="text-sm text-[var(--ink-muted)]">{option}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
