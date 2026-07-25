"use client";

import dynamic from "next/dynamic";

import {
  DashboardGridContext,
  type DashboardGridContextValue,
} from "@/components/dashboard/dashboard-grid-context";
import type { WidgetLayout } from "@/lib/domain";

const GridStackCanvas = dynamic(
  () => import("@/components/dashboard/gridstack-canvas"),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--paper)] text-sm text-[var(--ink-muted)]">
        Loading dashboard canvas…
      </div>
    ),
  },
);

export function DashboardGrid({
  dashboard,
  trackers,
  entries,
  range,
  editable,
  onEditWidget,
  onRemoveWidget,
  onLayoutChange,
}: DashboardGridContextValue & {
  onLayoutChange?: (
    updates: Array<{ id: string; layout: Partial<WidgetLayout> }>,
  ) => void;
}) {
  return (
    <DashboardGridContext.Provider
      value={{
        dashboard,
        trackers,
        entries,
        range,
        editable,
        onEditWidget,
        onRemoveWidget,
      }}
    >
      <GridStackCanvas onLayoutChange={onLayoutChange} />
    </DashboardGridContext.Provider>
  );
}
