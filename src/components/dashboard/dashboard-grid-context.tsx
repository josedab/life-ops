"use client";

import { createContext, useContext } from "react";

import type {
  Dashboard,
  TimeRange,
  Tracker,
  TrackerEntry,
} from "@/lib/domain";

export type DashboardGridContextValue = {
  dashboard: Dashboard;
  trackers: Tracker[];
  entries: TrackerEntry[];
  range: TimeRange;
  editable: boolean;
  onEditWidget?: (widgetId: string) => void;
  onRemoveWidget?: (widgetId: string) => void;
};

export const DashboardGridContext =
  createContext<DashboardGridContextValue | null>(null);

export function useDashboardGrid(): DashboardGridContextValue {
  const context = useContext(DashboardGridContext);
  if (!context) {
    throw new Error(
      "useDashboardGrid must be used within DashboardGridContext",
    );
  }
  return context;
}
